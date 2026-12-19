import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SleepTimerMenu } from '@/components/player/SleepTimerMenu';
import { SLEEP_TIMER_OPTIONS } from '@/lib/sleepTimer';
import type { SleepTimer } from '@/lib/sleepTimer';

describe('SleepTimerMenu (#1039)', () => {
  const onSelect = vi.fn();
  const onCancel = vi.fn();
  const menu = (sleepTimer: SleepTimer | null) => (
    <SleepTimerMenu sleepTimer={sleepTimer} onCancel={onCancel} onSelect={onSelect} />
  );

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('lists every option with no status when inactive', () => {
    render(menu(null));
    const group = screen.getByRole('group', { name: 'Sleep timer options' });
    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual(
      SLEEP_TIMER_OPTIONS.map(({ label }) => label)
    );
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  it.each(SLEEP_TIMER_OPTIONS)('selects $label', ({ option, label }) => {
    render(menu(null));
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(onSelect).toHaveBeenCalledWith(option);
  });

  it('counts down every second in a live region', () => {
    render(menu({ kind: 'duration', endsAt: Date.now() + 90_000 }));
    expect(screen.getByText('Stops in 1:30')).toHaveAttribute('aria-live', 'polite');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('Stops in 1:29')).toBeInTheDocument();
  });

  it('never shows a negative time once expired', () => {
    render(menu({ kind: 'duration', endsAt: Date.now() - 5_000 }));
    expect(screen.getByText('Stops in 0:00')).toBeInTheDocument();
  });

  it('shows the end-of-track status and cancels it', () => {
    render(menu({ kind: 'end-of-track' }));
    expect(screen.getByText('Stops at the end of this track')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('stops the countdown when the timer is cleared', () => {
    const { rerender } = render(menu({ kind: 'duration', endsAt: Date.now() + 90_000 }));
    expect(vi.getTimerCount()).toBe(1);
    rerender(menu(null));
    expect(vi.getTimerCount()).toBe(0);
  });
});
