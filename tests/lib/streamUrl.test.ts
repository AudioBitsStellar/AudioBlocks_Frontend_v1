import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Track } from '@/context/PlaybackContext';
import { buildStreamUrl, resolveStreamUrl } from '@/lib/player/streamUrl';

describe('streamUrl', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('builds a stream URL from the configured API base', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test/api');

    expect(buildStreamUrl('track-1')).toBe('https://api.example.test/api/stream/track-1');
  });

  it('uses a direct URL before the backend stream URL', () => {
    const track: Track = {
      id: 'track-1',
      title: 'Track',
      artist: 'Artist',
      cover: '',
      url: 'https://cdn.example.test/track.mp3',
    };

    expect(resolveStreamUrl(track, 0)).toBe('https://cdn.example.test/track.mp3');
  });

  it('falls back to the playlist position when a track id is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    const track: Track = { id: '', title: 'Track', artist: 'Artist', cover: '' };

    expect(resolveStreamUrl(track, 4)).toBe('/stream/track-4');
  });

  it('returns an empty URL for a missing track', () => {
    expect(resolveStreamUrl(undefined, 0)).toBe('');
  });
});
