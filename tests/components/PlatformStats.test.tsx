import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PlatformStats from '@/components/common/artist-hub/PlatformStats';

const mockUsePlatformStats = vi.fn();

vi.mock('@/hooks/usePlatformStats', () => ({
  usePlatformStats: () => mockUsePlatformStats(),
}));

beforeEach(() => {
  mockUsePlatformStats.mockReturnValue({
    stats: { artists: 1234, songs: 5678, albums: 90, streamers: 4321 },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  });
});

afterEach(cleanup);

describe('PlatformStats', () => {
  it('renders every label paired with the backend count', () => {
    render(<PlatformStats />);
    expect(screen.getByText('Artists').parentElement).toHaveTextContent('1,234Artists');
    expect(screen.getByText('Songs').parentElement).toHaveTextContent('5,678Songs');
    expect(screen.getByText('Albums').parentElement).toHaveTextContent('90Albums');
    expect(screen.getByText('Streamers').parentElement).toHaveTextContent('4,321Streamers');
  });

  it('keeps unavailable counts as placeholders instead of fabricating zero', () => {
    mockUsePlatformStats.mockReturnValue({
      stats: { artists: 1234, songs: null, albums: null, streamers: null },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(<PlatformStats />);
    expect(screen.getAllByText('...')).toHaveLength(3);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('shows a loading state while stats are loading', () => {
    mockUsePlatformStats.mockReturnValue({
      stats: { artists: null, songs: null, albums: null, streamers: null },
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    });

    render(<PlatformStats />);
    expect(screen.getByRole('status')).toHaveTextContent(/loading platform stats/i);
    expect(screen.queryByText('Artists')).not.toBeInTheDocument();
  });

  it('shows an error state with retry when every request fails', async () => {
    const refetch = vi.fn();
    mockUsePlatformStats.mockReturnValue({
      stats: { artists: null, songs: null, albums: null, streamers: null },
      isLoading: false,
      isError: true,
      refetch,
    });

    const user = userEvent.setup();
    render(<PlatformStats />);
    expect(screen.getByRole('alert')).toHaveTextContent(/unavailable/i);

    await user.click(screen.getByRole('button', { name: /retry platform stats/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps informational values out of the keyboard tab order', async () => {
    const user = userEvent.setup();
    render(<><PlatformStats /><button>Next action</button></>);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next action' })).toHaveFocus();
  });
});
