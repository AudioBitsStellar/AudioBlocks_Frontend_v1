import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AutoStackedCards from '@/components/common/StakedCard';

describe('AutoStackedCards (#998)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('renders default cards and advances and wraps on schedule', () => {
    render(<AutoStackedCards interval={1000} />);
    expect(screen.getByRole('heading', { name: 'Mountain Adventure' })).toBeInTheDocument();
    expect(screen.getByText('01 / 05')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('02 / 05')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText('01 / 05')).toBeInTheDocument();
  });

  it('selects cards using click, Tab, Enter and Space', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<AutoStackedCards />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Select Mountain Adventure' })).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByText('02 / 05')).toBeInTheDocument();
    await user.tab();
    await user.keyboard(' ');
    expect(screen.getByText('03 / 05')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to card 5' }));
    expect(screen.getByText('05 / 05')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to card 5' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Select Ocean Depths' }));
    expect(screen.getByText('02 / 05')).toBeInTheDocument();
  });

  it('pauses on hover and resumes when the pointer leaves', () => {
    render(<AutoStackedCards interval={1000} />);
    const stack = screen.getByRole('button', { name: 'Select Mountain Adventure' }).parentElement!;
    fireEvent.mouseEnter(stack);
    expect(screen.getByText('Paused')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText('01 / 05')).toBeInTheDocument();
    fireEvent.mouseLeave(stack);
    expect(screen.getByText('Auto-playing')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('02 / 05')).toBeInTheDocument();
  });

  it('can disable hover pausing and progress controls and cleans up timers', () => {
    const { unmount } = render(<AutoStackedCards interval={1000} pauseOnHover={false} showProgress={false} />);
    expect(screen.queryByRole('button', { name: 'Go to card 1' })).not.toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Select Mountain Adventure' }).parentElement!);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('02 / 05')).toBeInTheDocument();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  // Cards are local data; there is no remote loading or error state to simulate.
  it('handles empty data without invalid counters or timers and recovers when cards arrive', () => {
    const { rerender } = render(<AutoStackedCards cards={[]} />);
    expect(screen.getByRole('status')).toHaveTextContent('No cards available');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
    rerender(<AutoStackedCards />);
    expect(screen.getByText('01 / 05')).toBeInTheDocument();
  });

  it('keeps a single card stable without scheduling animation timers', () => {
    render(<AutoStackedCards cards={[{ id: 1, title: 'Only card', subtitle: 'Solo', color: '', gradient: '' }]} />);
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByText('01 / 01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select Only card' })).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
});
