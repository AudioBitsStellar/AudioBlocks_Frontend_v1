import React from 'react';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ArtistFeatures from '@/components/common/artist-hub/ArtistFeatures';

vi.mock('next/image', () => ({
  default: ({ fill: _fill, ...props }: React.ComponentProps<'img'> & { fill?: boolean }) => (
    <img {...props} />
  ),
}));

afterEach(cleanup);

// This component has no async data states or CTA handlers yet.
describe('ArtistFeatures', () => {
  it('renders its heading and named actions without providers', () => {
    render(<ArtistFeatures />);
    expect(screen.getByRole('heading', { name: 'Everything You Need To Track, Grow, And Monetize Your Music' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Get Started' })).toBeEnabled();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('supports tab order and native keyboard activation', async () => {
    const user = userEvent.setup();
    render(<ArtistFeatures />);
    const action0 = screen.getByRole('button', { name: 'Get Started' });
    const clicked0 = vi.fn();
    action0.addEventListener('click', clicked0);
    await user.tab();
    expect(action0).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(clicked0).toHaveBeenCalledTimes(2);
  });

  it('keeps its content available after repeated pointer activation', async () => {
    const user = userEvent.setup();
    render(<ArtistFeatures />);
    for (const action of screen.getAllByRole('button')) {
      await user.dblClick(action);
      expect(action).toBeEnabled();
    }
    expect(screen.getByRole('heading', { name: 'Everything You Need To Track, Grow, And Monetize Your Music' })).toBeInTheDocument();
  });

  it('preserves accessible image names and actions when artwork fails to load', () => {
    render(<ArtistFeatures />);
    const artwork = screen.getAllByRole('img');
    expect(artwork).toHaveLength(4);
    for (const image of artwork) {
      expect(image).toHaveAccessibleName();
      fireEvent.error(image);
      expect(image).toHaveAccessibleName();
    }
    expect(screen.getByRole('button', { name: 'Get Started' })).toBeEnabled();
  });
});

