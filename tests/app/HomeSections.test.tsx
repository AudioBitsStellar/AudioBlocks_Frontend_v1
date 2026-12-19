import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeSections from '@/app/(home)/HomeSections';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';

const mocks = vi.hoisted(() => ({
  useScrollRestoration: vi.fn(),
  usePullToRefresh: vi.fn(),
  useQueryClient: vi.fn(),
  refetchQueries: vi.fn(),
}));

vi.mock('@/hooks/useScrollRestoration', () => ({
  useScrollRestoration: (...args: unknown[]) => mocks.useScrollRestoration(...args),
}));

vi.mock('@/hooks/usePullToRefresh', () => ({
  usePullToRefresh: (...args: unknown[]) => mocks.usePullToRefresh(...args),
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => mocks.useQueryClient(),
}));

vi.mock('@/components/common/RecentlyPlayed', () => ({
  RecentlyPlayed: ({ variant }: { variant: string }) => (
    <div data-testid="recently-played" data-variant={variant}>
      Recently Played
    </div>
  ),
}));

vi.mock('@/components/common/LazySection', () => ({
  default: ({ children, minHeight }: { children: React.ReactNode; minHeight: number }) => (
    <section data-testid="lazy-section" style={{ minHeight }}>
      {children}
    </section>
  ),
}));

vi.mock('@/components/common/PullToRefreshIndicator', () => ({
  PullToRefreshIndicator: (props: unknown) => (
    <div data-testid="pull-to-refresh-indicator" {...props}>
      Pull to Refresh
    </div>
  ),
}));

vi.mock('@/components/ui/Skeleton', () => ({
  Skeleton: ({ style }: { style: React.CSSProperties }) => (
    <div data-testid="skeleton" style={style}>
      Skeleton
    </div>
  ),
}));

describe('HomeSections', () => {
  beforeEach(() => {
    mocks.useScrollRestoration.mockReset();
    mocks.usePullToRefresh.mockReturnValue({
      isRefreshing: false,
      onTouchStart: vi.fn(),
      onTouchMove: vi.fn(),
      onTouchEnd: vi.fn(),
    });
    mocks.useQueryClient.mockReturnValue({
      refetchQueries: mocks.refetchQueries,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the component with all sections', () => {
    render(<HomeSections />);

    expect(screen.getByTestId('recently-played')).toBeInTheDocument();
    expect(screen.getByTestId('pull-to-refresh-indicator')).toBeInTheDocument();

    const lazySections = screen.getAllByTestId('lazy-section');
    expect(lazySections).toHaveLength(5);
  });

  it('calls useScrollRestoration with "home" key', () => {
    render(<HomeSections />);

    expect(mocks.useScrollRestoration).toHaveBeenCalledWith('home');
  });

  it('initializes pull-to-refresh with refetch callback', () => {
    render(<HomeSections />);

    expect(mocks.usePullToRefresh).toHaveBeenCalledWith({
      onRefresh: expect.any(Function),
    });
  });

  it('calls queryClient.refetchQueries on pull-to-refresh', () => {
    const onRefreshCallback = vi.fn();
    mocks.usePullToRefresh.mockReturnValue({
      isRefreshing: false,
      onTouchStart: vi.fn(),
      onTouchMove: vi.fn(),
      onTouchEnd: vi.fn(),
    });

    // Get the callback passed to usePullToRefresh
    const { rerender } = render(<HomeSections />);
    const callArgs = mocks.usePullToRefresh.mock.calls[0][0];
    callArgs.onRefresh();

    expect(mocks.refetchQueries).toHaveBeenCalledWith({ type: 'active' });
  });

  it('sets correct min-height for each lazy section', () => {
    render(<HomeSections />);

    const lazySections = screen.getAllByTestId('lazy-section');
    expect(lazySections[0]).toHaveStyle({ minHeight: '360px' });
    expect(lazySections[1]).toHaveStyle({ minHeight: '420px' });
    expect(lazySections[2]).toHaveStyle({ minHeight: '480px' });
    expect(lazySections[3]).toHaveStyle({ minHeight: '420px' });
    expect(lazySections[4]).toHaveStyle({ minHeight: '320px' });
  });

  it('renders RecentlyPlayed with home variant', () => {
    render(<HomeSections />);

    const recentlyPlayed = screen.getByTestId('recently-played');
    expect(recentlyPlayed).toHaveAttribute('data-variant', 'home');
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(<HomeSections />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
