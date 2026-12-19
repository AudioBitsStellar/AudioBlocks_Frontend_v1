import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtistReleases from '@/components/releases/ArtistReleases';
import { getArtistReleases } from '@/lib/releases';

vi.mock('@/lib/releases', async (original) => ({
  ...(await original<typeof import('@/lib/releases')>()),
  getArtistReleases: vi.fn(),
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('ArtistReleases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading status, then populated release links with cover fallback', async () => {
    vi.mocked(getArtistReleases).mockResolvedValueOnce([
      {
        id: 'rel-1',
        title: 'Midnight Echoes',
        type: 'album',
        artistId: 'artist-1',
        releaseDate: '2025-05-01T00:00:00.000Z',
        tracks: [],
      },
      {
        id: 'rel 2',
        title: 'Summer Single',
        type: 'single',
        artistId: 'artist-1',
        coverArt: 'https://cdn.example.com/cover.jpg',
        releaseDate: '2024-08-15T00:00:00.000Z',
        tracks: [],
      },
    ]);

    renderWithQuery(<ArtistReleases artistId="artist-1" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading releases…');

    const link1 = await screen.findByRole('link', { name: /Midnight Echoes/i });
    expect(link1).toHaveAttribute('href', '/release/rel-1');
    expect(screen.getByAltText('Midnight Echoes cover')).toHaveAttribute('src', '/placeholder-cover.svg');
    expect(screen.getByText('Album · 2025')).toBeInTheDocument();

    const link2 = screen.getByRole('link', { name: /Summer Single/i });
    expect(link2).toHaveAttribute('href', '/release/rel%202');
    expect(screen.getByAltText('Summer Single cover')).toHaveAttribute(
      'src',
      'https://cdn.example.com/cover.jpg'
    );
  });

  it('renders empty state when artist has no releases', async () => {
    vi.mocked(getArtistReleases).mockResolvedValueOnce([]);
    renderWithQuery(<ArtistReleases artistId="artist-empty" />);

    expect(await screen.findByText('No releases yet.')).toBeInTheDocument();
  });

  it('renders error alert and retries fetch via keyboard/button interaction', async () => {
    const user = userEvent.setup();
    vi.mocked(getArtistReleases)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([
        {
          id: 'rel-ok',
          title: 'Recovered EP',
          type: 'ep',
          artistId: 'artist-1',
          releaseDate: '2025-02-01T00:00:00.000Z',
          tracks: [],
        },
      ]);

    renderWithQuery(<ArtistReleases artistId="artist-1" />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Unable to load releases.');

    const retryBtn = screen.getByRole('button', { name: 'Retry' });
    retryBtn.focus();
    expect(retryBtn).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Recovered EP/i })).toBeInTheDocument();
    });
    expect(getArtistReleases).toHaveBeenCalledTimes(2);
  });
});
