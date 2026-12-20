import { usePathname } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebVitalsReporter from '@/components/WebVitalsReporter';
import { recordWebVital } from '@/lib/metrics/webVitalsStore';

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
}));

vi.mock('next/web-vitals', () => ({
  useReportWebVitals: vi.fn(),
}));

// The reporter's only side effect is writing to the in-memory store (which in
// turn calls analytics). Mock it so tests never touch analytics or network code.
vi.mock('@/lib/metrics/webVitalsStore', () => ({
  recordWebVital: vi.fn(),
}));

const mockUsePathname = vi.mocked(usePathname);
const mockUseReportWebVitals = vi.mocked(useReportWebVitals);
const mockRecordWebVital = vi.mocked(recordWebVital);

interface VitalMetric {
  id?: string;
  name: string;
  value: number;
  rating?: string;
  delta?: number;
  navigationType?: string;
  entries?: unknown[];
}

let reportMetric: (metric: VitalMetric) => void;

const makeMetric = (overrides: Partial<VitalMetric> = {}): VitalMetric => ({
  id: 'v3-1',
  name: 'LCP',
  value: 1875.5,
  rating: 'good',
  delta: 1875.5,
  navigationType: 'navigate',
  entries: [],
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRecordWebVital.mockImplementation(() => {});
  mockUsePathname.mockReturnValue('/library');
  mockUseReportWebVitals.mockImplementation((callback) => {
    reportMetric = callback as unknown as (metric: VitalMetric) => void;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('WebVitalsReporter', () => {
  it('renders nothing and registers a web-vitals callback', () => {
    const { container } = render(<WebVitalsReporter />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mockUseReportWebVitals).toHaveBeenCalledTimes(1);
    expect(typeof reportMetric).toBe('function');
  });

  it('records each reported vital against the current route', () => {
    render(<WebVitalsReporter />);

    act(() => {
      reportMetric(makeMetric({ name: 'LCP', value: 1875.5 }));
      reportMetric(makeMetric({ name: 'CLS', value: 0.08, rating: 'good' }));
    });

    expect(mockRecordWebVital).toHaveBeenCalledTimes(2);
    expect(mockRecordWebVital).toHaveBeenNthCalledWith(1, '/library', {
      name: 'LCP',
      value: 1875.5,
    });
    expect(mockRecordWebVital).toHaveBeenNthCalledWith(2, '/library', {
      name: 'CLS',
      value: 0.08,
    });
  });

  it('attributes metrics to the new route after a navigation', () => {
    const { rerender } = render(<WebVitalsReporter />);
    act(() => {
      reportMetric(makeMetric({ name: 'INP', value: 120 }));
    });

    mockUsePathname.mockReturnValue('/artists/sol');
    rerender(<WebVitalsReporter />);

    act(() => {
      reportMetric(makeMetric({ name: 'INP', value: 240 }));
    });

    expect(mockRecordWebVital).toHaveBeenNthCalledWith(1, '/library', {
      name: 'INP',
      value: 120,
    });
    expect(mockRecordWebVital).toHaveBeenNthCalledWith(2, '/artists/sol', {
      name: 'INP',
      value: 240,
    });
  });

  it.each([
    { label: 'null', pathname: null },
    { label: 'an empty string', pathname: '' },
  ])('falls back to root when the pathname is $label', ({ pathname }) => {
    mockUsePathname.mockReturnValue(pathname);

    render(<WebVitalsReporter />);

    act(() => {
      reportMetric(makeMetric({ name: 'TTFB', value: 420.25 }));
    });

    expect(mockRecordWebVital).toHaveBeenCalledWith('/', { name: 'TTFB', value: 420.25 });
  });

  it('propagates store failures instead of silently dropping the metric', () => {
    mockRecordWebVital.mockImplementation(() => {
      throw new Error('analytics unavailable');
    });

    render(<WebVitalsReporter />);

    expect(() => reportMetric(makeMetric())).toThrow('analytics unavailable');
    expect(mockRecordWebVital).toHaveBeenCalledWith('/library', {
      name: 'LCP',
      value: 1875.5,
    });
  });

  it('exposes no roles or focusable elements and never traps keyboard navigation', async () => {
    const user = userEvent.setup();
    const { container } = render(<WebVitalsReporter />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(
      document.body.querySelectorAll('a, button, input, select, textarea, [tabindex]')
    ).toHaveLength(0);
    expect(document.activeElement).toBe(document.body);

    await user.tab();
    await user.keyboard('{Enter}');

    expect(document.activeElement).toBe(document.body);
    expect(mockRecordWebVital).not.toHaveBeenCalled();
  });
});
