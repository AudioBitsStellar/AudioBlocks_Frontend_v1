import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowedPlaylistsList } from '@/components/playlist/FollowedPlaylistsList';

const mocks = vi.hoisted(() => ({ session: vi.fn(), followed: vi.fn() }));
vi.mock('@/hooks/useHasAuthSession', () => ({ useHasAuthSession: mocks.session }));
vi.mock('@/hooks/usePlaylists', () => ({ useFollowedPlaylists: mocks.followed }));

const playlists = [
  { id: 'p1', name: 'Focus', userId: 'u1' },
  { id: 'p2', name: 'Gym', userId: 'u2' },
];

describe('FollowedPlaylistsList (#1045)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.session.mockReturnValue(true);
    mocks.followed.mockReturnValue({ data: playlists });
  });

  it('renders nothing and does not query when signed out', () => {
    mocks.session.mockReturnValue(false);
    const { container } = render(<FollowedPlaylistsList />);
    expect(container).toBeEmptyDOMElement();
    expect(mocks.followed).not.toHaveBeenCalled();
  });

  it.each([
    ['loading', { data: undefined, isLoading: true }],
    ['failed', { data: undefined, isError: true }],
    ['empty', { data: [] }],
  ])('renders nothing when the query is %s', (_state, result) => {
    mocks.followed.mockReturnValue(result);
    const { container } = render(<FollowedPlaylistsList />);
    expect(container).toBeEmptyDOMElement();
  });

  it('links to each followed playlist', () => {
    render(<FollowedPlaylistsList className="mt-4" />);
    expect(screen.getByRole('region', { name: 'Followed playlists' })).toHaveClass('mt-4');
    expect(screen.getByRole('link', { name: 'Focus' })).toHaveAttribute(
      'href',
      '/dashboard/playlist/p1'
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('collapses and expands from the keyboard', async () => {
    const user = userEvent.setup();
    render(<FollowedPlaylistsList />);
    const toggle = screen.getByRole('button', { name: 'Followed playlists' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    await user.keyboard(' ');
    expect(screen.getByRole('list')).toBeInTheDocument();
  });
});
