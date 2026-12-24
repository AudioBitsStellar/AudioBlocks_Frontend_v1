import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchOverlayHistory, type SearchHistoryItem } from '@/components/search/SearchOverlayHistory';

const SAMPLE_ITEMS: SearchHistoryItem[] = [
  { query: 'afrobeats', timestamp: 1700000000000 },
  { query: 'amapiano', timestamp: 1700000005000 },
];

describe('SearchOverlayHistory', () => {
  it('returns null when suggestions is empty', () => {
    const { container } = render(
      <SearchOverlayHistory
        optionClass={() => 'opt'}
        selectedIndex={-1}
        suggestions={[]}
        onClear={vi.fn()}
        onHoverIndex={vi.fn()}
        onRemove={vi.fn()}
        onSelect={vi.fn()}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders recent searches, highlights selectedIndex, and handles select/remove/clear actions', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    const onClear = vi.fn();
    const onHoverIndex = vi.fn();

    render(
      <SearchOverlayHistory
        optionClass={(i) => (i === 1 ? 'opt active' : 'opt')}
        selectedIndex={1}
        suggestions={SAMPLE_ITEMS}
        onClear={onClear}
        onHoverIndex={onHoverIndex}
        onRemove={onRemove}
        onSelect={onSelect}
      />
    );

    expect(screen.getByText('Recent Searches')).toBeInTheDocument();

    const activeWrapper = screen.getByRole('button', { name: 'amapiano' }).closest('[role="presentation"]');
    expect(activeWrapper).toHaveAttribute('aria-current', 'true');
    expect(activeWrapper).toHaveClass('opt active');

    await user.click(screen.getByRole('button', { name: 'afrobeats' }));
    expect(onSelect).toHaveBeenCalledWith('afrobeats');

    await user.click(screen.getByRole('button', { name: "Remove 'amapiano' from history" }));
    expect(onRemove).toHaveBeenCalledWith('amapiano');

    await user.click(screen.getByRole('button', { name: 'Clear search history' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('supports keyboard activation and hover index updates', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onHoverIndex = vi.fn();

    render(
      <SearchOverlayHistory
        optionClass={() => 'opt'}
        selectedIndex={0}
        suggestions={SAMPLE_ITEMS}
        onClear={vi.fn()}
        onHoverIndex={onHoverIndex}
        onRemove={vi.fn()}
        onSelect={onSelect}
      />
    );

    const firstItemBtn = screen.getByRole('button', { name: 'afrobeats' });
    firstItemBtn.focus();
    expect(firstItemBtn).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('afrobeats');

    const secondWrapper = screen.getByRole('button', { name: 'amapiano' }).closest('[role="presentation"]')!;
    await user.hover(secondWrapper);
    expect(onHoverIndex).toHaveBeenCalledWith(1);
  });
});
