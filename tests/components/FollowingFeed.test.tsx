import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowingFeed } from '@/components/common/dashboard/FollowingFeed';

vi.mock('@/components/ui/ArtworkImage', () => ({ ArtworkImage: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }));
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });

describe('FollowingFeed', () => {
  it('renders releases and persists likes toggled by mouse and keyboard', async () => {
    const user = userEvent.setup();
    render(<FollowingFeed />);
    expect(screen.getAllByRole('button', { name: /^Play / })).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Like New Horizons' }));
    expect(JSON.parse(localStorage.getItem('likedReleases')!)).toEqual(['1']);
    expect(screen.getByRole('button', { name: 'Unlike New Horizons' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Like New Horizons' })).toHaveFocus();
    expect(JSON.parse(localStorage.getItem('likedReleases')!)).toEqual([]);
  });

  it('restores saved likes', () => {
    localStorage.setItem('likedReleases', '["2"]');
    render(<FollowingFeed />);
    expect(screen.getByRole('button', { name: 'Unlike Summer Vibes' })).toBeInTheDocument();
  });

  it.each(['followedArtists', 'likedReleases'])('handles malformed %s with empty guidance', key => {
    localStorage.setItem(key, '{invalid');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<FollowingFeed />);
    expect(screen.getByText('No releases yet from followed artists')).toBeInTheDocument();
    expect(screen.getByText('Follow artists to see their new releases here')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(error).toHaveBeenCalledWith('Failed to load following feed:', expect.any(Error));
  });
});
