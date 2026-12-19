import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import FullScreenLoader from '@/components/common/home/FullScreenLoader';

describe('FullScreenLoader (#1014)', () => {
  it('announces a loading status that covers the viewport', () => {
    render(<FullScreenLoader />);
    expect(screen.getByRole('status', { name: 'Loading' })).toHaveClass('fixed', 'inset-0');
  });

  it('adds no keyboard stops', () => {
    render(<FullScreenLoader />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('is removed on unmount', () => {
    const { unmount } = render(<FullScreenLoader />);
    unmount();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
