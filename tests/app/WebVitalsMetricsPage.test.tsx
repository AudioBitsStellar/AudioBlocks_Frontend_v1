import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebVitalsMetricsPage from '@/app/internal/metrics/web-vitals/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';
import type { RouteVitalsSummary } from '@/lib/metrics/webVitalsStore';

const mocks = vi.hoisted(() => ({
  getWebVitalsSummary: vi.fn<() => RouteVitalsSummary[]>(),
}));

// The page only reads the in-memory store; mocking it keeps the test free of
// analytics side effects from `recordWebVital`.
vi.mock('@/lib/metrics/webVitalsStore', () => ({
  getWebVitalsSummary: () => mocks.getWebVitalsSummary(),
}));

const summary = (route: string, metrics: RouteVitalsSummary['metrics']): RouteVitalsSummary => ({
  route,
  metrics,
});

const vital = (p75: number, rating: 'good' | 'needs-improvement' | 'poor') => ({
  p75,
  avg: p75,
  rating,
  samples: 3,
});

describe('WebVitalsMetricsPage', () => {
  // axe-core relies on real timers, so only the polling tests opt into fake ones.
  beforeEach(() => {
    mocks.getWebVitalsSummary.mockReset().mockReturnValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows an empty-state message before any vitals are reported', async () => {
    const { container } = render(<WebVitalsMetricsPage />);

    expect(screen.getByText(/No Web Vitals reported yet/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });

  it('renders a p75 table per route with formatted values and rating colours', () => {
    mocks.getWebVitalsSummary.mockReturnValue([
      summary('/', {
        LCP: vital(2100.4, 'good'),
        INP: vital(320.6, 'needs-improvement'),
        CLS: vital(0.31234, 'poor'),
        FCP: vital(1500, 'good'),
        TTFB: vital(640, 'good'),
      }),
      summary('/dashboard', { LCP: vital(4800, 'poor') }),
    ]);

    render(<WebVitalsMetricsPage />);

    const table = screen.getByRole('table');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent);
    expect(headers).toEqual([
      'Route',
      'LCP (p75)',
      'INP (p75)',
      'CLS (p75)',
      'FCP (p75)',
      'TTFB (p75)',
    ]);

    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);

    const home = within(rows[1]).getAllByRole('cell');
    expect(home.map((cell) => cell.textContent)).toEqual([
      '/',
      '2100 ms',
      '321 ms',
      '0.312',
      '1500 ms',
      '640 ms',
    ]);
    expect(within(home[1]).getByText('2100 ms')).toHaveClass('text-green-400');
    expect(within(home[2]).getByText('321 ms')).toHaveClass('text-yellow-400');
    expect(within(home[3]).getByText('0.312')).toHaveClass('text-red-400');
  });

  it('shows a placeholder dash for metrics a route has not reported', () => {
    mocks.getWebVitalsSummary.mockReturnValue([
      summary('/dashboard', { LCP: vital(4800, 'poor') }),
    ]);

    render(<WebVitalsMetricsPage />);

    const cells = within(screen.getAllByRole('row')[1]).getAllByRole('cell');
    expect(cells.map((cell) => cell.textContent)).toEqual([
      '/dashboard',
      '4800 ms',
      '—',
      '—',
      '—',
      '—',
    ]);
  });

  it('refreshes the table every 2 seconds and stops polling on unmount', () => {
    vi.useFakeTimers();
    const { unmount } = render(<WebVitalsMetricsPage />);
    expect(screen.getByText(/No Web Vitals reported yet/)).toBeInTheDocument();
    expect(mocks.getWebVitalsSummary).toHaveBeenCalledTimes(1);

    mocks.getWebVitalsSummary.mockReturnValue([
      summary('/search', { TTFB: vital(900, 'needs-improvement') }),
    ]);
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(mocks.getWebVitalsSummary).toHaveBeenCalledTimes(2);
    expect(screen.getByText('/search')).toBeInTheDocument();

    unmount();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(mocks.getWebVitalsSummary).toHaveBeenCalledTimes(2);
  });

  it('falls back to the empty state if the store later reports no routes', () => {
    vi.useFakeTimers();
    mocks.getWebVitalsSummary.mockReturnValue([summary('/', { LCP: vital(1000, 'good') })]);
    render(<WebVitalsMetricsPage />);
    expect(screen.getByRole('table')).toBeInTheDocument();

    mocks.getWebVitalsSummary.mockReturnValue([]);
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText(/No Web Vitals reported yet/)).toBeInTheDocument();
  });

  it('has no axe accessibility violations when the table is populated', async () => {
    mocks.getWebVitalsSummary.mockReturnValue([
      summary('/', { LCP: vital(2100, 'good'), CLS: vital(0.05, 'good') }),
    ]);

    const { container } = render(<WebVitalsMetricsPage />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
