import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';

describe('VerifiedBadge', () => {
  it('renders the Verified Artist label with default medium icon size', () => {
    const { container } = render(<VerifiedBadge />);

    expect(screen.getByText('Verified Artist')).toBeInTheDocument();

    const badge = container.querySelector('[data-slot="badge"]');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-green-500/20', 'text-green-400', 'border-green-500/50');

    const icon = container.querySelector('svg');
    expect(icon).toHaveAttribute('width', '16');
    expect(icon).toHaveAttribute('height', '16');
  });

  it.each([
    ['sm', '12'],
    ['md', '16'],
    ['lg', '20'],
  ] as const)('maps size=%s to icon dimension %spx', (size, expectedDimension) => {
    const { container } = render(<VerifiedBadge size={size} />);
    const icon = container.querySelector('svg');

    expect(icon).toHaveAttribute('width', expectedDimension);
    expect(icon).toHaveAttribute('height', expectedDimension);
  });

  it('merges custom className with the badge styles', () => {
    const { container } = render(<VerifiedBadge className="ml-2 custom-badge" />);
    const badge = container.querySelector('[data-slot="badge"]');

    expect(badge).toHaveClass('ml-2', 'custom-badge', 'bg-green-500/20');
  });
});
