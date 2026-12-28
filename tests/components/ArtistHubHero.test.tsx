import React from 'react';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ArtistHubHero from '@/components/common/artist-hub/ArtistHubHero';

vi.mock('next/image', () => ({
  default: ({ fill: _fill, ...props }: React.ComponentProps<'img'> & { fill?: boolean }) => (
    <img {...props} />
  ),
}));

vi.mock('@/hooks/usePlatformStats', () => ({
  usePlatformStats: () => ({
    stats: { artists: 1234, songs: 5678, albums: 90, streamers: 4321 },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

afterEach(cleanup);

// This component has no async data states or CTA handlers yet.
describe('ArtistHubHero', () => {
  it('renders its heading and named actions without providers', () => {
    render(<ArtistHubHero />);
    expect(screen.getByRole('heading', { name: 'Monetize, Grow & Engage' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Claim Your Profile' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Upload New Track' })).toBeEnabled();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('supports tab order and native keyboard activation', async () => {
    const user = userEvent.setup();
    render(<ArtistHubHero />);
    const action0 = screen.getByRole('button', { name: 'Claim Your Profile' });
    const clicked0 = vi.fn();
    action0.addEventListener('click', clicked0);
    await user.tab();
    expect(action0).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(clicked0).toHaveBeenCalledTimes(2);
    const action1 = screen.getByRole('button', { name: 'Upload New Track' });
    const clicked1 = vi.fn();
    action1.addEventListener('click', clicked1);
    await user.tab();
    expect(action1).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(clicked1).toHaveBeenCalledTimes(2);
  });

  it('keeps its content available after repeated pointer activation', async () => {
    const user = userEvent.setup();
    render(<ArtistHubHero />);
    for (const action of screen.getAllByRole('button')) {
      await user.dblClick(action);
      expect(action).toBeEnabled();
    }
    expect(screen.getByRole('heading', { name: 'Monetize, Grow & Engage' })).toBeInTheDocument();
  });

  it('preserves accessible image names and actions when artwork fails to load', () => {
    render(<ArtistHubHero />);
    const artwork = screen.getAllByRole('img');
    expect(artwork).toHaveLength(1);
    for (const image of artwork) {
      expect(image).toHaveAccessibleName();
      fireEvent.error(image);
      expect(image).toHaveAccessibleName();
    }
    expect(screen.getByRole('button', { name: 'Claim Your Profile' })).toBeEnabled();
  });
});

