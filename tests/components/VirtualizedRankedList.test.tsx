import { Component, type ReactNode } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVirtualizer } from '@tanstack/react-virtual';
import { VirtualizedRankedList, type VirtualizedRankedItem } from '@/components/common/VirtualizedRankedList';

vi.mock('@tanstack/react-virtual', () => ({ useVirtualizer: vi.fn() }));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p role="alert">Unable to render rankings</p> : this.props.children; }
}

describe('VirtualizedRankedList (#999)', () => {
  const items: VirtualizedRankedItem[] = [
    { id: 'a', title: 'First track', subtitle: 'First artist', value: 0 },
    { id: 'b', title: 'Second track' },
  ];
  const virtualizer = vi.mocked(useVirtualizer);

  beforeEach(() => {
    virtualizer.mockReturnValue({
      getTotalSize: () => 1120,
      getVirtualItems: () => [
        { index: 5, key: 'row-5', start: 280 },
        { index: 6, key: 'row-6', start: 336 },
      ],
      measureElement: vi.fn(),
    } as unknown as ReturnType<typeof useVirtualizer>);
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('renders an empty semantic list without placeholder rows', () => {
    render(<VirtualizedRankedList items={[]} />);
    expect(screen.getByRole('list')).toBeEmptyDOMElement();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('renders ranks, optional subtitles and zero values without virtualization at the threshold', () => {
    render(<VirtualizedRankedList items={items} threshold={2} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('1')).toBeInTheDocument();
    expect(within(rows[0]).getByText('First track')).toBeInTheDocument();
    expect(within(rows[0]).getByText('First artist')).toBeInTheDocument();
    expect(within(rows[0]).getByText('0')).toBeInTheDocument();
    expect(within(rows[1]).getByText('2')).toBeInTheDocument();
    expect(within(rows[1]).queryByText('First artist')).not.toBeInTheDocument();
    expect(virtualizer).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false, count: 2 }));
  });

  it('renders only the virtual window with absolute positions and accessible ranks', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({ id: `${index}`, title: `Track ${index}` }));
    render(<VirtualizedRankedList items={many} estimateHeight={60} maxHeight="50vh" className="rankings" />);
    const list = screen.getByRole('list', { name: 'Ranked list' });
    expect(list).toHaveStyle({ height: '1120px' });
    expect(list.parentElement).toHaveStyle({ maxHeight: '50vh' });
    expect(list.parentElement).toHaveClass('rankings');
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveAttribute('aria-posinset', '6');
    expect(rows[0]).toHaveAttribute('aria-setsize', '20');
    expect(rows[0]).toHaveStyle({ transform: 'translateY(280px)' });
    expect(within(rows[0]).getByText('Track 5')).toBeInTheDocument();
    expect(screen.queryByText('Track 0')).not.toBeInTheDocument();
    const options = virtualizer.mock.calls.at(-1)![0];
    expect(options.enabled).toBe(true);
    expect(options.estimateSize(0)).toBe(60);
    expect(options.getScrollElement()).toBe(list.parentElement);
  });

  it.each([false, true])('supports custom row actions and keyboard access (virtual=%s)', async (isVirtual) => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const renderItem = vi.fn((item: VirtualizedRankedItem, rank: number, virtual: boolean) => (
      <button onClick={() => onSelect(item.id, rank, virtual)}>{item.title}</button>
    ));
    const many = Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, title: `Track ${index}` }));
    render(<VirtualizedRankedList items={many} threshold={isVirtual ? 0 : 8} renderItem={renderItem} />);
    const index = isVirtual ? 5 : 0;
    await user.tab();
    expect(screen.getByRole('button', { name: `Track ${index}` })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(`${index}`, index + 1, isVirtual);
    expect(renderItem).toHaveBeenCalledWith(many[index], index + 1, isVirtual);
  });

  // There is no fetching/loading/error API; renderer failures belong to the caller's boundary.
  it('lets the caller handle a failed custom renderer', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <VirtualizedRankedList items={items} renderItem={() => { throw new Error('Render failed'); }} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to render rankings');
  });
});
