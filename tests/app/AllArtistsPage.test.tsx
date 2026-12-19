import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AllArtistsPage from '@/app/dashboard/all-artists/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';
import type { ArtistListItem } from '@/hooks/queries/artists';

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  push: vi.fn(),
  refetch: vi.fn(),
  useArtists: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/all-artists',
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
vi.mock('@/hooks/queries/artists', () => ({
  useArtists: (...args: unknown[]) => mocks.useArtists(...args),
}));
// Hover prefetch would hit the query client; it is not under test here.
vi.mock('@/hooks/usePrefetch', () => ({
  usePrefetchArtist: () => ({}),
}));

type QueryState = {
  data?: { items: ArtistListItem[]; total: number };
  error?: unknown;
  isError?: boolean;
  isLoading?: boolean;
};

function mockQuery(state: QueryState) {
  mocks.useArtists.mockReturnValue({
    data: undefined,
    error: null,
    isError: false,
    isLoading: false,
    refetch: mocks.refetch,
    ...state,
  });
}

const artists: ArtistListItem[] = [
  {
    id: 'artist-1',
    name: 'Nova Lane',
    username: 'novalane',
    profileImage: 'https://cdn.example.com/nova.jpg',
    isVerified: true,
  },
  { id: 'artist 2', name: 'Echo Park', username: null, profileImage: null, pageCover: null },
];

describe('AllArtistsPage', () => {
  beforeEach(() => {
    mocks.searchParams = new URLSearchParams();
    mocks.push.mockReset();
    mocks.refetch.mockReset();
    mocks.useArtists.mockReset();
  });

  it('renders the heading, breadcrumb and a card per artist', () => {
    mockQuery({ data: { items: artists, total: 2 } });

    render(<AllArtistsPage />);

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('All Artists');
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute(
      'href',
      '/dashboard'
    );

    const nova = screen.getByRole('link', { name: 'View Nova Lane' });
    expect(nova).toHaveAttribute('href', '/dashboard/artist/artist-1');
    expect(within(nova).getByText('@novalane')).toBeInTheDocument();
    expect(within(nova).getByText('Verified Artist')).toBeInTheDocument();
    expect(within(nova).getByRole('img', { name: 'Artwork for Nova Lane' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/nova.jpg'
    );

    // IDs are URL-encoded, and missing artwork falls back to a labelled placeholder.
    const echo = screen.getByRole('link', { name: 'View Echo Park' });
    expect(echo).toHaveAttribute('href', '/dashboard/artist/artist%202');
    expect(within(echo).queryByText('Verified Artist')).not.toBeInTheDocument();
    expect(
      within(echo).getByRole('img', { name: 'Cover art for Echo Park unavailable' })
    ).toBeInTheDocument();

    expect(mocks.useArtists).toHaveBeenCalledWith(1, 12);
    expect(screen.queryByRole('navigation', { name: /pagination/i })).not.toBeInTheDocument();
  });

  it('shows a loading status while artists are fetched', () => {
    mockQuery({ isLoading: true });

    render(<AllArtistsPage />);

    expect(screen.getByRole('status', { name: 'Loading artists' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View / })).not.toBeInTheDocument();
  });

  it('shows the error message and retries when the request fails', () => {
    mockQuery({ isError: true, error: new Error('Network down'), data: { items: [], total: 40 } });

    render(<AllArtistsPage />);

    expect(screen.getByText('Network down')).toBeInTheDocument();
    // Pagination is hidden on error even when a total is known.
    expect(screen.queryByRole('button', { name: 'Page 2' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to a generic error message for non-Error failures', () => {
    mockQuery({ isError: true, error: 'boom' });

    render(<AllArtistsPage />);

    expect(screen.getByText('Unable to load artists.')).toBeInTheDocument();
  });

  it('shows an empty state when there are no artists', () => {
    mockQuery({ data: { items: [], total: 0 } });

    render(<AllArtistsPage />);

    expect(screen.getByText('No artists to show yet.')).toBeInTheDocument();
  });

  it('falls back from name to username to a generic label', () => {
    mockQuery({
      data: {
        items: [
          { id: 'a', name: '   ', username: 'handle' },
          { id: 'b', name: null, username: null },
        ],
        total: 2,
      },
    });

    render(<AllArtistsPage />);

    expect(screen.getByRole('link', { name: 'View handle' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View Artist' })).toBeInTheDocument();
  });

  it.each(['0', '-2', '1.5', 'abc'])('treats an invalid page param (%s) as page 1', (page) => {
    mocks.searchParams = new URLSearchParams({ page });
    mockQuery({ data: { items: artists, total: 2 } });

    render(<AllArtistsPage />);

    expect(mocks.useArtists).toHaveBeenCalledWith(1, 12);
  });

  it('paginates through the URL when there is more than one page', () => {
    mocks.searchParams = new URLSearchParams({ page: '2' });
    mockQuery({ data: { items: artists, total: 30 } });

    render(<AllArtistsPage />);

    expect(mocks.useArtists).toHaveBeenCalledWith(2, 12);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(mocks.push).toHaveBeenCalledWith('/dashboard/all-artists?page=3');
  });

  it.each([
    ['populated', { data: { items: artists, total: 30 } }],
    ['loading', { isLoading: true }],
    ['error', { isError: true, error: new Error('Network down') }],
    ['empty', { data: { items: [], total: 0 } }],
  ] as const)('has no axe accessibility violations in the %s state', async (_, state) => {
    mockQuery(state);

    const { container } = render(<AllArtistsPage />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
