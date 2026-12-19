import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MIN_QUERY_LENGTH,
  SEARCH_URL_DEBOUNCE_MS,
  SearchResults,
} from '@/components/search/SearchResults';

const mockPush = vi.fn();
const mockUsePathname = vi.fn(() => '/search');
const mockUseSearchParams = vi.fn(() => new URLSearchParams());
const mockAddSearch = vi.fn();
const mockPlayTrack = vi.fn();
const mockUseInfiniteQuery = vi.fn();
const mockUseInfiniteScroll = vi.fn(() => ({ sentinelRef: { current: null } }));
const mockSearchSongs = vi.fn();

vi.mock('@dynamic-labs/sdk-react-core', () => ({
  useDynamicContext: () => ({ user: { userId: 'user-1' } }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => mockUsePathname(),
  useSearchParams: () => mockUseSearchParams(),
}));

vi.mock('@/hooks/useSearchHistory', () => ({
  useSearchHistory: () => ({ addSearch: mockAddSearch }),
}));

vi.mock('@/context/PlaybackContext', () => ({
  usePlayback: () => ({ playTrack: mockPlayTrack }),
}));

vi.mock('@/hooks/useInfiniteQuery', () => ({
  useInfiniteQuery: (...args: unknown[]) => mockUseInfiniteQuery(...args),
}));

vi.mock('@/hooks/useInfiniteScroll', () => ({
  useInfiniteScroll: (...args: unknown[]) => mockUseInfiniteScroll(...args),
}));

vi.mock('@/lib/searchService', () => ({
  searchSongs: (...args: unknown[]) => mockSearchSongs(...args),
}));

describe('SearchResults', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPush.mockReset();
    mockAddSearch.mockReset();
    mockPlayTrack.mockReset();
    mockUsePathname.mockReturnValue('/search');
    mockUseSearchParams.mockReturnValue(new URLSearchParams());
    mockUseInfiniteQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isLoadingMore: false,
      hasNextPage: false,
      error: null,
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('prompts for minimum query length when query is shorter than MIN_QUERY_LENGTH', () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams('q=a'));
    render(<SearchResults />);

    expect(
      screen.getByText(`Type at least ${MIN_QUERY_LENGTH} characters to search.`),
    ).toBeInTheDocument();
  });

  it('debounces typed input before pushing updated query to URL', () => {
    render(<SearchResults />);

    const input = screen.getByRole('searchbox', { name: 'Search songs and artists' });
    fireEvent.change(input, { target: { value: 'afro' } });

    expect(mockPush).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(SEARCH_URL_DEBOUNCE_MS);
    });

    expect(mockPush).toHaveBeenCalledWith('/search?q=afro', { scroll: false });
  });

  it('renders loading, error+retry, and empty states', () => {
    const refetch = vi.fn();
    mockUseSearchParams.mockReturnValue(new URLSearchParams('q=nova'));
    mockUseInfiniteQuery.mockReturnValue({
      data: [],
      isLoading: true,
      isLoadingMore: false,
      hasNextPage: false,
      error: null,
      fetchNextPage: vi.fn(),
      refetch,
    });

    const { rerender } = render(<SearchResults />);
    expect(screen.getByRole('status')).toHaveTextContent('Searching for "nova"');

    mockUseInfiniteQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isLoadingMore: false,
      hasNextPage: false,
      error: new Error('fail'),
      fetchNextPage: vi.fn(),
      refetch,
    });
    rerender(<SearchResults />);
    expect(screen.getByRole('alert')).toHaveTextContent('Search failed. Please try again.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);

    mockUseInfiniteQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isLoadingMore: false,
      hasNextPage: false,
      error: null,
      fetchNextPage: vi.fn(),
      refetch,
    });
    rerender(<SearchResults />);
    expect(screen.getByText('No results for "nova".')).toBeInTheDocument();
  });

  it('renders songs, plays available tracks, disables unavailable ones, and records search history', () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams('q=solar&genre=electronic'));
    mockUseInfiniteQuery.mockReturnValue({
      data: [
        { id: 's1', title: 'Solar Flare', artist: 'DJ Nova', cover: '/c1.jpg', available: true },
        {
          id: 's2',
          title: 'Locked Track',
          artist: 'DJ Nova',
          cover: '/c2.jpg',
          available: false,
        },
      ],
      isLoading: false,
      isLoadingMore: false,
      hasNextPage: false,
      error: null,
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    });

    render(<SearchResults />);

    expect(screen.getByText('Genre: electronic')).toBeInTheDocument();
    expect(screen.getByText('Solar Flare')).toBeInTheDocument();
    expect(mockAddSearch).toHaveBeenCalledWith('solar');

    const playBtn = screen.getByRole('button', { name: 'Play Solar Flare' });
    fireEvent.click(playBtn);
    expect(mockPlayTrack).toHaveBeenCalledWith(expect.objectContaining({ id: 's1' }));

    expect(screen.getByRole('button', { name: 'Play Locked Track' })).toBeDisabled();
  });
});
