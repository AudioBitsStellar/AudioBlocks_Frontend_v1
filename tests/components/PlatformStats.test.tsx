import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import PlatformStats from '@/components/common/artist-hub/PlatformStats';

afterEach(cleanup);

// There is no API or loading/error state; unavailable counts use placeholders.
describe('PlatformStats', () => {
  it('renders every label paired with an unavailable count', () => {
    render(<PlatformStats />);
    for (const label of ['Artists', 'Songs', 'Albums', 'Streamers']) {
      expect(screen.getByText(label).parentElement).toHaveTextContent('...' + label);
    }
    expect(screen.getAllByText('...')).toHaveLength(4);
  });

  it('does not fabricate counts on rerender without data', () => {
    const { rerender } = render(<PlatformStats />);
    rerender(<PlatformStats />);
    expect(screen.getAllByText('...')).toHaveLength(4);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('keeps informational values out of the keyboard tab order', async () => {
    const user = userEvent.setup();
    render(<><PlatformStats /><button>Next action</button></>);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next action' })).toHaveFocus();
  });
});
