import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AllCollectionsPage from '@/app/dashboard/all-collections/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';
import type { Collection } from '@/hooks/queries/collections';

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  push: vi.fn(),
  refetch: vi.fn(),
  useCollections: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/all-collections',
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => mocks.searchParams,
}));
vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));
// lib/ipfs is not under test; treating every URL as non-IPFS keeps ArtworkImage on its plain path.
vi.mock('@/lib/ipfs', () => ({ ipfsGatewayUrls: () => [] }));
vi.mock('@/hooks/queries/collections', () => ({
  useCollections: (...args: unknown[]) => mocks.useCollections(...args),
}));
// Hover prefetch would hit the query client; it is not under test here.
vi.mock('@/hooks/usePrefetch', () => ({
  usePrefetchCollection: () => ({}),
}));

type QueryState = {
  data?: { items: Collection[]; total: number };
  error?: unknown;
  isError?: boolean;
  isLoading?: boolean;
};

function mockQuery(state: QueryState) {
  mocks.useCollections.mockReturnValue({
    data: undefined,
    error: null,
    isError: false,
    isLoading: false,
    refetch: mocks.refetch,
    ...state,
  });
}

const collection = (over: Partial<Collection>): Collection => ({
  id: 'collection-1',
  title: 'Midnight Tapes',
  artist: 'Nova Lane',
  cover: 'https://cdn.example.com/midnight.jpg',
  trackCount: 8,
  published: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

const collections: Collection[] = [
  collection({}),
  collection({ id: 'ep 2', title: 'Single Spin', artist: '', cover: '', trackCount: 1 }),
];

describe('AllCollectionsPage', () => {
  beforeEach(() => {
    mocks.searchParams = new URLSearchParams();
    mocks.push.mockReset();
    mocks.refetch.mockReset();
    mocks.useCollections.mockReset();
  });

  it('renders the heading, breadcrumb and a card per collection', () => {
    mockQuery({ data: { items: collections, total: 2 } });

    render(<AllCollectionsPage />);

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('All Collections');
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute(
      'href',
      '/dashboard'
    );

    const midnight = screen.getByRole('link', { name: 'View Midnight Tapes' });
    expect(midnight).toHaveAttribute('href', '/dashboard/collection/collection-1');
    expect(within(midnight).getByText('Nova Lane')).toBeInTheDocument();
    expect(within(midnight).getByText('8 tracks')).toBeInTheDocument();
    expect(
      within(midnight).getByRole('img', { name: 'Cover art for Midnight Tapes' })
    ).toHaveAttribute('src', 'https://cdn.example.com/midnight.jpg');

    expect(mocks.useCollections).toHaveBeenCalledWith(1, 12);
    expect(screen.queryByRole('navigation', { name: /pagination/i })).not.toBeInTheDocument();
  });

  it('handles a single-track collection with no artist or cover', () => {
    mockQuery({ data: { items: collections, total: 2 } });

    render(<AllCollectionsPage />);

    const single = screen.getByRole('link', { name: 'View Single Spin' });
    // IDs are URL-encoded, the track count is singular, and the artist falls back.
    expect(single).toHaveAttribute('href', '/dashboard/collection/ep%202');
    expect(within(single).getByText('1 track')).toBeInTheDocument();
    expect(within(single).getByText('Unknown artist')).toBeInTheDocument();
    expect(
      within(single).getByRole('img', { name: 'Cover art for Single Spin unavailable' })
    ).toBeInTheDocument();
  });

  it('shows a loading status while collections are fetched', () => {
    mockQuery({ isLoading: true });

    render(<AllCollectionsPage />);

    expect(screen.getByRole('status', { name: 'Loading collections' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View / })).not.toBeInTheDocument();
  });

  it('shows the error message and retries when the request fails', () => {
    mockQuery({ isError: true, error: new Error('Server error'), data: { items: [], total: 40 } });

    render(<AllCollectionsPage />);

    expect(screen.getByText('Server error')).toBeInTheDocument();
    // Pagination is hidden on error even when a total is known.
    expect(screen.queryByRole('button', { name: 'Page 2' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to a generic error message for non-Error failures', () => {
    mockQuery({ isError: true, error: { status: 500 } });

    render(<AllCollectionsPage />);

    expect(screen.getByText('Unable to load collections.')).toBeInTheDocument();
  });

  it('shows an empty state when there are no collections', () => {
    mockQuery({ data: { items: [], total: 0 } });

    render(<AllCollectionsPage />);

    expect(screen.getByText('No collections to show yet.')).toBeInTheDocument();
  });

  it.each(['0', '-1', '2.5', 'last'])('treats an invalid page param (%s) as page 1', (page) => {
    mocks.searchParams = new URLSearchParams({ page });
    mockQuery({ data: { items: collections, total: 2 } });

    render(<AllCollectionsPage />);

    expect(mocks.useCollections).toHaveBeenCalledWith(1, 12);
  });

  it('paginates through the URL when there is more than one page', () => {
    mocks.searchParams = new URLSearchParams({ page: '3' });
    mockQuery({ data: { items: collections, total: 36 } });

    render(<AllCollectionsPage />);

    expect(mocks.useCollections).toHaveBeenCalledWith(3, 12);
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(mocks.push).toHaveBeenCalledWith('/dashboard/all-collections?page=1');
  });

  it.each([
    ['populated', { data: { items: collections, total: 36 } }],
    ['loading', { isLoading: true }],
    ['error', { isError: true, error: new Error('Server error') }],
    ['empty', { data: { items: [], total: 0 } }],
  ] as const)('has no axe accessibility violations in the %s state', async (_, state) => {
    mockQuery(state);

    const { container } = render(<AllCollectionsPage />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
