import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArtistProfileView } from '@/components/artist/ArtistProfileView';
import { getArtistPerks, getArtistSongs, type ArtistProfile } from '@/lib/artistService';
import { isFeatureEnabled } from '@/lib/featureFlags';

const mockPlayTracks = vi.fn();
const mockPlayTrack = vi.fn();

vi.mock('@/context/PlaybackContext', () => ({
  usePlayback: () => ({
    playTracks: mockPlayTracks,
    playTrack: mockPlayTrack,
  }),
}));

vi.mock('@/components/common/FollowButton', () => ({
  FollowButton: ({ userId }: { userId: string }) => (
    <button type="button">Follow {userId}</button>
  ),
}));

vi.mock('@/components/releases/ArtistReleases', () => ({
  default: ({ artistId }: { artistId: string }) => (
    <div>Releases for {artistId}</div>
  ),
}));

vi.mock('@/hooks/queries/users', () => ({
  getInitials: (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join(''),
}));

vi.mock('@/lib/artistService', async (original) => ({
  ...(await original<typeof import('@/lib/artistService')>()),
  getArtistSongs: vi.fn(),
  getArtistPerks: vi.fn(),
}));

vi.mock('@/lib/featureFlags', () => ({
  isFeatureEnabled: vi.fn(() => false),
}));

const artist: ArtistProfile = {
  id: 'artist-1',
  username: 'adawaves',
  name: 'Ada Waves',
  bio: 'Singer and producer.',
  profileImage: null,
  pageCover: null,
  website: 'https://example.com/ada',
  totalStreams: 12345,
};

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

describe('ArtistProfileView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isFeatureEnabled).mockReturnValue(false);
    vi.mocked(getArtistPerks).mockResolvedValue([]);
  });

  it('renders the profile header, initials fallback, streams and safe website link', async () => {
    vi.mocked(getArtistSongs).mockResolvedValue([]);

    renderWithQuery(<ArtistProfileView artist={artist} />);

    expect(screen.getByRole('heading', { name: 'Ada Waves' })).toBeInTheDocument();
    expect(screen.getByText('@adawaves')).toBeInTheDocument();
    expect(screen.getByText('AW')).toBeInTheDocument();
    expect(screen.getByText('Singer and producer.')).toBeInTheDocument();
    expect(screen.getByText('12,345 streams')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Follow artist-1' })).toBeInTheDocument();
    expect(screen.getByText('Releases for artist-1')).toBeInTheDocument();

    const website = screen.getByRole('link', { name: 'Website' });
    expect(website).toHaveAttribute('href', 'https://example.com/ada');
    expect(website).toHaveAttribute('target', '_blank');
    expect(website).toHaveAttribute('rel', 'noopener noreferrer nofollow');

    expect(await screen.findByText('No songs yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play top songs' })).toBeDisabled();
  });

  it('does not render an unsafe website URL', async () => {
    vi.mocked(getArtistSongs).mockResolvedValue([]);

    renderWithQuery(
      <ArtistProfileView artist={{ ...artist, website: 'javascript:alert(1)' }} />
    );

    expect(screen.queryByRole('link', { name: 'Website' })).not.toBeInTheDocument();
    expect(await screen.findByText('No songs yet.')).toBeInTheDocument();
  });

  it('shows a loading status while songs are being fetched', () => {
    vi.mocked(getArtistSongs).mockReturnValue(new Promise(() => {}));

    renderWithQuery(<ArtistProfileView artist={artist} />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading songs…');
    expect(screen.getByRole('button', { name: 'Play top songs' })).toBeDisabled();
  });

  it('plays playable tracks, disables unavailable tracks, and plays top songs from the keyboard', async () => {
    const user = userEvent.setup();
    vi.mocked(getArtistSongs).mockResolvedValue([
      {
        id: 'song-1',
        title: 'First Light',
        streamUrl: 'https://cdn.example.com/first-light.m3u8',
        url: 'https://cdn.example.com/first-light.m3u8',
      },
      {
        id: 'song-2',
        title: 'Hidden Track',
        available: false,
        streamUrl: 'https://cdn.example.com/hidden.m3u8',
      },
    ]);

    renderWithQuery(<ArtistProfileView artist={artist} />);

    const firstTrack = await screen.findByRole('button', { name: /First Light/i });
    expect(firstTrack).toBeEnabled();
    expect(screen.getByRole('button', { name: /Hidden Track/i })).toBeDisabled();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();

    await user.click(firstTrack);
    expect(mockPlayTrack).toHaveBeenCalledTimes(1);
    expect(mockPlayTrack.mock.calls[0][0]).toMatchObject({
      id: 'song-1',
      title: 'First Light',
    });

    const playTop = screen.getByRole('button', { name: 'Play top songs' });
    playTop.focus();
    expect(playTop).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(mockPlayTracks).toHaveBeenCalledTimes(1);
    expect(mockPlayTracks.mock.calls[0][0]).toHaveLength(1);
    expect(mockPlayTracks.mock.calls[0][0][0]).toMatchObject({ id: 'song-1' });
  });

  it('renders an error alert and retries loading songs', async () => {
    const user = userEvent.setup();
    vi.mocked(getArtistSongs)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([
        {
          id: 'song-9',
          title: 'Recovered Song',
          streamUrl: 'https://cdn.example.com/recovered.m3u8',
          url: 'https://cdn.example.com/recovered.m3u8',
        },
      ]);

    renderWithQuery(<ArtistProfileView artist={artist} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Unable to load songs.');

    const retry = screen.getByRole('button', { name: 'Retry' });
    retry.focus();
    expect(retry).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(
      await screen.findByRole('button', { name: /Recovered Song/i })
    ).toBeInTheDocument();
    expect(getArtistSongs).toHaveBeenCalledTimes(2);
  });

  it('falls back to the username when the artist has no name', async () => {
    vi.mocked(getArtistSongs).mockResolvedValue([]);

    renderWithQuery(
      <ArtistProfileView artist={{ ...artist, name: null, totalStreams: undefined }} />
    );

    expect(screen.getByRole('heading', { name: 'adawaves' })).toBeInTheDocument();
    expect(screen.queryByText(/streams/i)).not.toBeInTheDocument();
    expect(await screen.findByText('No songs yet.')).toBeInTheDocument();
  });

  it('renders fan perks only when the feature is enabled and perks exist', async () => {
    vi.mocked(isFeatureEnabled).mockReturnValue(true);
    vi.mocked(getArtistSongs).mockResolvedValue([]);
    vi.mocked(getArtistPerks).mockResolvedValue([
      { id: 'perk-1', title: 'Early access', description: 'Hear demos first.' },
      { id: 'perk-2', title: 'Signed vinyl', description: null },
    ]);

    renderWithQuery(<ArtistProfileView artist={artist} />);

    expect(
      await screen.findByRole('heading', { name: 'Fan perks' })
    ).toBeInTheDocument();
    expect(screen.getByText('Early access')).toBeInTheDocument();
    expect(screen.getByText('Hear demos first.')).toBeInTheDocument();
    expect(screen.getByText('Signed vinyl')).toBeInTheDocument();
    await waitFor(() => expect(getArtistPerks).toHaveBeenCalledWith('artist-1'));
  });

  it('does not fetch or render perks when the feature is disabled', async () => {
    vi.mocked(getArtistSongs).mockResolvedValue([]);

    renderWithQuery(<ArtistProfileView artist={artist} />);

    expect(await screen.findByText('No songs yet.')).toBeInTheDocument();
    expect(getArtistPerks).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('heading', { name: 'Fan perks' })
    ).not.toBeInTheDocument();
  });
});
