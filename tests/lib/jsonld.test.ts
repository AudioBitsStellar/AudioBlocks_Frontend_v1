import { describe, expect, it } from 'vitest';
import {
  generateArtistJsonLd,
  generateBreadcrumbJsonLd,
  generateOrganizationJsonLd,
  generateReleaseJsonLd,
  generateSongJsonLd,
} from '@/lib/jsonld';

describe('JSON-LD helpers', () => {
  it('generates song metadata and omits optional fields when absent', () => {
    expect(
      JSON.parse(
        generateSongJsonLd({
          id: 'song-1',
          title: 'Song',
          artist: 'Artist',
        })
      )
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'MusicRecording',
      name: 'Song',
      byArtist: { '@type': 'MusicGroup', name: 'Artist' },
    });
  });

  it('includes artist links and converts song duration to schema.org format', () => {
    const song = JSON.parse(
      generateSongJsonLd({
        id: 'song-1',
        title: 'Song',
        artist: 'Artist',
        artistId: 'artist-1',
        duration: 125,
      })
    );

    expect(song.byArtist.url).toBe('/artist/artist-1');
    expect(song.duration).toBe('PT2M5S');
  });

  it('omits empty artist metadata and retains non-empty genres', () => {
    const minimal = JSON.parse(generateArtistJsonLd({ id: 'artist-1', name: 'Artist' }));
    expect(minimal).not.toHaveProperty('genre');
    expect(minimal).not.toHaveProperty('interactionStatistic');

    const withGenres = JSON.parse(
      generateArtistJsonLd({ id: 'artist-1', name: 'Artist', genres: ['jazz'] })
    );
    expect(withGenres.genre).toEqual(['jazz']);
  });

  it('includes release track positions and handles an empty track list', () => {
    const release = JSON.parse(
      generateReleaseJsonLd({
        id: 'release-1',
        title: 'Album',
        releaseType: 'Album',
        artist: 'Artist',
        tracks: [{ title: 'First', trackNumber: 1 }],
      })
    );
    expect(release.numTracks).toBe(1);
    expect(release.track[0]).toMatchObject({ name: 'First', position: 1 });

    const empty = JSON.parse(
      generateReleaseJsonLd({
        id: 'release-2',
        title: 'Empty',
        releaseType: 'Single',
        artist: 'Artist',
        tracks: [],
      })
    );
    expect(empty.albumProductionType).toBe('https://schema.org/SingleReleaseType');
    expect(empty).not.toHaveProperty('track');
  });

  it('generates organization and ordered breadcrumb metadata', () => {
    expect(JSON.parse(generateOrganizationJsonLd())).toMatchObject({
      '@type': 'Organization',
      name: 'AudioBlocks',
    });
    expect(
      JSON.parse(
        generateBreadcrumbJsonLd([
          { name: 'Home', url: '/' },
          { name: 'Artist', url: '/artist/1' },
        ])
      ).itemListElement
    ).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
      { '@type': 'ListItem', position: 2, name: 'Artist', item: '/artist/1' },
    ]);
  });
});
