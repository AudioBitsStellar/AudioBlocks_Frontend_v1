import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ArtistUpgrade from '@/components/common/artist-hub/ArtistUpgrade';

afterEach(cleanup);

// This component has no async data states or CTA handlers yet.
describe('ArtistUpgrade', () => {
  it('renders its heading and named actions without providers', () => {
    render(<ArtistUpgrade />);
    expect(screen.getByRole('heading', { name: 'Upgrade Your Experience' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Claim Your Profile' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Join waitlist' })).toBeEnabled();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('supports tab order and native keyboard activation', async () => {
    const user = userEvent.setup();
    render(<ArtistUpgrade />);
    const action0 = screen.getByRole('button', { name: 'Claim Your Profile' });
    const clicked0 = vi.fn();
    action0.addEventListener('click', clicked0);
    await user.tab();
    expect(action0).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(clicked0).toHaveBeenCalledTimes(2);
    const action1 = screen.getByRole('button', { name: 'Join waitlist' });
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
    render(<ArtistUpgrade />);
    for (const action of screen.getAllByRole('button')) {
      await user.dblClick(action);
      expect(action).toBeEnabled();
    }
    expect(screen.getByRole('heading', { name: 'Upgrade Your Experience' })).toBeInTheDocument();
  });
});

