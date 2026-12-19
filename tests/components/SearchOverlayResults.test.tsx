/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  MIN_QUERY_LENGTH,
  RESULT_GROUPS,
  SearchOverlayResults,
  groupResults,
} from '@/components/search/SearchOverlayResults';
import type { SearchResult } from '@/lib/exploreService';

vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    onClick,
  }: {
    children: ReactNode;
    href: string;
    onClick?: () => void;
  }) => (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  ),
}));

const sampleResults: SearchResult[] = [
  { id: 'c1', title: 'Midnight Vault', subtitle: 'Album', type: 'collection', image: '' },
  { id: 't1', title: 'Solaris', subtitle: 'DJ Nova', type: 'track', image: '/solaris.jpg' },
  { id: 'a1', title: 'DJ Nova', subtitle: 'Artist', type: 'artist', image: '/nova.jpg' },
];

describe('SearchOverlayResults', () => {
  it('groupResults orders results by RESULT_GROUPS with accurate offsets', () => {
    const { groups, ordered } = groupResults(sampleResults);

    expect(RESULT_GROUPS).toEqual(['track', 'artist', 'collection']);
    expect(groups.map((g) => ({ type: g.type, offset: g.offset }))).toEqual([
      { type: 'track', offset: 0 },
      { type: 'artist', offset: 1 },
      { type: 'collection', offset: 2 },
    ]);
    expect(ordered.map((r) => r.id)).toEqual(['t1', 'a1', 'c1']);
  });

  it('returns null when trimmedQuery is empty', () => {
    const { container } = render(
      <SearchOverlayResults
        error={null}
        groups={[]}
        loading={false}
        minQueryLength={MIN_QUERY_LENGTH}
        optionClass={() => 'opt'}
        ordered={[]}
        selectedIndex={-1}
        trimmedQuery=""
        onHoverIndex={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders grouped options, supports click/Enter/hover, and encodes "See all results" link', () => {
    const { groups, ordered } = groupResults(sampleResults);
    const onSelect = vi.fn();
    const onHoverIndex = vi.fn();

    render(
      <SearchOverlayResults
        error={null}
        groups={groups}
        loading={false}
        minQueryLength={MIN_QUERY_LENGTH}
        optionClass={(idx) => (idx === 1 ? 'selected-opt' : 'opt')}
        ordered={ordered}
        selectedIndex={1}
        trimmedQuery="nova mix"
        onHoverIndex={onHoverIndex}
        onSelect={onSelect}
      />,
    );

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'tracks' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'artists' })).toBeInTheDocument();

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveClass('selected-opt');

    fireEvent.mouseEnter(options[2]);
    expect(onHoverIndex).toHaveBeenCalledWith(2);

    fireEvent.click(options[0]);
    expect(onSelect).toHaveBeenCalledWith('Solaris');

    fireEvent.keyDown(options[1], { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('DJ Nova');

    const seeAll = screen.getByRole('link', { name: /See all results for "nova mix"/i });
    expect(seeAll).toHaveAttribute('href', '/search?q=nova%20mix');
    fireEvent.click(seeAll);
    expect(onSelect).toHaveBeenCalledWith('nova mix');
  });

  it('renders error alert, loading status, and empty state messages appropriately', () => {
    const { rerender } = render(
      <SearchOverlayResults
        error={new Error('Network down')}
        groups={[]}
        loading={false}
        minQueryLength={MIN_QUERY_LENGTH}
        optionClass={() => 'opt'}
        ordered={[]}
        selectedIndex={-1}
        trimmedQuery="sol"
        onHoverIndex={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Search is unavailable right now. Please try again.',
    );

    rerender(
      <SearchOverlayResults
        error={null}
        groups={[]}
        loading={true}
        minQueryLength={MIN_QUERY_LENGTH}
        optionClass={() => 'opt'}
        ordered={[]}
        selectedIndex={-1}
        trimmedQuery="sol"
        onHoverIndex={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('Searching...')).toBeInTheDocument();

    rerender(
      <SearchOverlayResults
        error={null}
        groups={[]}
        loading={false}
        minQueryLength={MIN_QUERY_LENGTH}
        optionClass={() => 'opt'}
        ordered={[]}
        selectedIndex={-1}
        trimmedQuery="unknown"
        onHoverIndex={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('No results found for "unknown"')).toBeInTheDocument();
  });
});
