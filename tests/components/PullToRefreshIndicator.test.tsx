import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PullToRefreshIndicator } from '@/components/common/PullToRefreshIndicator';

// Presentation only: no fetching, error prop, or keyboard action is exposed.
describe('PullToRefreshIndicator (#997)', () => {
  const idle = { isRefreshing: false, pullDistance: 0, progress: 0, thresholdReached: false };

  it('renders nothing at rest and after a refresh completes', () => {
    const { container, rerender } = render(<PullToRefreshIndicator {...idle} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<PullToRefreshIndicator {...idle} isRefreshing />);
    expect(screen.getByText('Refreshing…')).toBeInTheDocument();
    rerender(<PullToRefreshIndicator {...idle} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('announces pulling, release, and loading states politely', () => {
    const { container, rerender } = render(
      <PullToRefreshIndicator {...idle} pullDistance={20} progress={0.5} />,
    );
    expect(screen.getByText('Pull to refresh')).toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute('aria-live', 'polite');
    expect(container.firstChild).toHaveStyle({ transform: 'translateY(0px)' });
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toHaveStyle({ transform: 'rotate(135deg)' });
    rerender(<PullToRefreshIndicator {...idle} pullDistance={80} thresholdReached />);
    expect(screen.getByText('Release to refresh')).toBeInTheDocument();
    expect(container.firstChild).toHaveStyle({ transform: 'translateY(40px)' });
    rerender(<PullToRefreshIndicator {...idle} isRefreshing thresholdReached />);
    expect(screen.getByText('Refreshing…')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveClass('animate-spin');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
