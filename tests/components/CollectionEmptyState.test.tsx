import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { CollectionEmptyState } from '@/components/collection/CollectionEmptyState';

afterEach(cleanup);

describe('CollectionEmptyState', () => {
  it('explains the empty collection and exposes the marketplace destination', async () => {
    const user = userEvent.setup();
    render(<CollectionEmptyState />);
    expect(screen.getByRole('heading', { name: 'No NFTs yet', level: 3 })).toBeInTheDocument();
    expect(screen.getByText(/You don't own any music NFTs yet/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Browse Marketplace' });
    expect(link).toHaveAttribute('href', '/marketPlace');
    await user.tab();
    expect(link).toHaveFocus();
  });

  it('accepts custom styling and hides decorative icons from assistive technology', () => {
    render(<CollectionEmptyState className="custom-empty" />);
    expect(screen.getByTestId('collection-empty-state')).toHaveClass('custom-empty');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
