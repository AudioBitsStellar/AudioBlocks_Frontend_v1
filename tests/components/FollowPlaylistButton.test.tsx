import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowPlaylistButton } from '@/components/playlist/FollowPlaylistButton';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  followed: vi.fn(),
  toggle: vi.fn(),
  mutate: vi.fn(),
}));
vi.mock('@/hooks/useHasAuthSession', () => ({ useHasAuthSession: mocks.session }));
vi.mock('@/hooks/usePlaylists', () => ({
  useFollowedPlaylists: mocks.followed,
  useToggleFollowPlaylist: mocks.toggle,
}));

const playlist = { id: 'p1', name: 'Focus', userId: 'u1' };

describe('FollowPlaylistButton (#1044)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.session.mockReturnValue(true);
    mocks.followed.mockReturnValue({ data: [], isLoading: false });
    mocks.toggle.mockReturnValue({ mutate: mocks.mutate, isPending: false });
  });

  it('is hidden when signed out', () => {
    mocks.session.mockReturnValue(false);
    const { container } = render(<FollowPlaylistButton isOwner={false} playlist={playlist} />);
    expect(container).toBeEmptyDOMElement();
    expect(mocks.followed).toHaveBeenCalledWith(false);
  });

  it('is hidden for the owner', () => {
    const { container } = render(<FollowPlaylistButton isOwner playlist={playlist} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a busy, disabled button while loading', () => {
    mocks.followed.mockReturnValue({ data: undefined, isLoading: true });
    render(<FollowPlaylistButton isOwner={false} playlist={playlist} />);
    const button = screen.getByRole('button', { name: 'Loading follow status' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('follows from the keyboard', async () => {
    const user = userEvent.setup();
    render(<FollowPlaylistButton isOwner={false} playlist={playlist} />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Follow' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(mocks.mutate).toHaveBeenCalledWith({ playlist, follow: true });
  });

  it('unfollows a followed playlist', async () => {
    mocks.followed.mockReturnValue({ data: [playlist], isLoading: false });
    render(<FollowPlaylistButton isOwner={false} playlist={playlist} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Following' }));
    expect(mocks.mutate).toHaveBeenCalledWith({ playlist, follow: false });
  });

  it('is disabled while a toggle is pending', () => {
    mocks.toggle.mockReturnValue({ mutate: mocks.mutate, isPending: true });
    render(<FollowPlaylistButton isOwner={false} playlist={playlist} />);
    expect(screen.getByRole('button', { name: 'Follow' })).toBeDisabled();
  });

  it('falls back to Follow when the followed list fails to load', () => {
    mocks.followed.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    render(<FollowPlaylistButton isOwner={false} playlist={playlist} />);
    expect(screen.getByRole('button', { name: 'Follow' })).toBeEnabled();
  });
});
