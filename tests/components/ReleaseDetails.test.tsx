import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ReleaseDetails from '@/components/releases/ReleaseDetails';
import { PlaybackProvider } from '@/context/PlaybackContext';
import type { Release } from '@/lib/releases';

vi.mock('@/context/PlaybackContext', () => ({
  PlaybackProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('@/components/music/PlayCollection', () => ({
  default: ({ label, tracks }: { label: string; tracks: unknown[] }) => (
    <button disabled={tracks.length === 0} type="button">
      {label}
    </button>
  ),
}));

vi.mock('@/components/music/TrackList', () => ({
  default: ({ tracks }: { tracks: Array<{ id: string; title: string }> }) => (
    <ul aria-label="Release tracks">
      {tracks.map((t) => (
        <li key={t.id}>{t.title}</li>
      ))}
    </ul>
  ),
}));

describe('ReleaseDetails', () => {
  const baseRelease: Release = {
    id: 'rel-1',
    title: 'Horizon Beats',
    type: 'album',
    artistId: 'artist 42',
    artist: { name: 'DJ Nova' },
    releaseDate: '2025-03-15T00:00:00.000Z',
    tracks: [
      {
        trackNumber: 2,
        song: {
          id: 's-2',
          title: 'Second Track',
          artist: 'DJ Nova',
          duration: 180,
          hlsMasterUrl: 'https://cdn.example.com/2.m3u8',
          status: 'ready',
        },
      },
      {
        trackNumber: 1,
        song: {
          id: 's-1',
          title: 'First Track',
          artist: 'DJ Nova',
          duration: 150,
          hlsMasterUrl: 'https://cdn.example.com/1.m3u8',
          status: 'ready',
        },
      },
    ],
  };

  it('renders release heading, type badge, encoded artist link, formatted UTC date, and sorted tracks', () => {
    render(
      <PlaybackProvider>
        <ReleaseDetails release={baseRelease} />
      </PlaybackProvider>
    );

    expect(screen.getByRole('heading', { name: 'Horizon Beats', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Album')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'DJ Nova' })).toHaveAttribute('href', '/artist/artist%2042');
    expect(screen.getByText('March 15, 2025')).toBeInTheDocument();
    expect(screen.getByText(/2 tracks/)).toBeInTheDocument();
    expect(screen.getByAltText('Horizon Beats cover')).toHaveAttribute('src', '/placeholder-cover.svg');

    const items = screen.getAllByRole('listitem');
    expect(items.map((el) => el.textContent)).toEqual(['First Track', 'Second Track']);
    expect(screen.getByRole('button', { name: 'Play release' })).toBeEnabled();
  });

  it('falls back to username or default Artist label and handles empty tracklist', () => {
    const emptyRelease: Release = {
      id: 'rel-empty',
      title: 'Untitled Demo',
      type: 'single',
      artistId: 'artist-9',
      coverArt: 'https://cdn.example.com/art.png',
      releaseDate: '2025-01-01T00:00:00.000Z',
      tracks: [],
    };

    render(
      <PlaybackProvider>
        <ReleaseDetails release={emptyRelease} />
      </PlaybackProvider>
    );

    expect(screen.getByRole('link', { name: 'Artist' })).toHaveAttribute('href', '/artist/artist-9');
    expect(screen.getByAltText('Untitled Demo cover')).toHaveAttribute('src', 'https://cdn.example.com/art.png');
    expect(screen.getByText(/0 tracks/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play release' })).toBeDisabled();
  });
});
