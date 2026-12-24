import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateSmartPlaylistDialog } from '@/components/playlist/CreateSmartPlaylistDialog';
import { buildSmartPlaylistPayload } from '@/lib/smartPlaylist';
import type { SmartPlaylistDraft } from '@/lib/smartPlaylist';

const mocks = vi.hoisted(() => ({ mutate: vi.fn(), create: vi.fn() }));
vi.mock('@/hooks/usePlaylists', () => ({ useCreateSmartPlaylist: mocks.create }));
vi.mock('@/components/playlist/SmartPlaylistEditor', () => ({
  SmartPlaylistEditor: ({
    draft,
    errors,
    onChange,
  }: {
    draft: SmartPlaylistDraft;
    errors: string[];
    onChange: (draft: SmartPlaylistDraft) => void;
  }) => (
    <div>
      <input
        aria-label="Genres"
        value={draft.genres}
        onChange={(event) => onChange({ ...draft, genres: event.target.value })}
      />
      {errors.map((error) => (
        <p key={error} role="alert">
          {error}
        </p>
      ))}
    </div>
  ),
}));

describe('CreateSmartPlaylistDialog (#1043)', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.create.mockReturnValue({ mutate: mocks.mutate, isPending: false });
  });

  it('renders no dialog when closed', () => {
    render(<CreateSmartPlaylistDialog open={false} onClose={onClose} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('creates the playlist and closes on success', async () => {
    const user = userEvent.setup();
    render(<CreateSmartPlaylistDialog open onClose={onClose} />);
    await user.type(screen.getByLabelText('Name'), 'Focus');
    await user.type(screen.getByLabelText('Genres'), 'Jazz');
    await user.click(screen.getByRole('button', { name: 'Create playlist' }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    const [payload, options] = mocks.mutate.mock.calls[0];
    expect(payload).toEqual(buildSmartPlaylistPayload('Focus', { genres: ['Jazz'] }));
    expect(onClose).not.toHaveBeenCalled();
    options.onSuccess();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows errors and does not submit an empty form', async () => {
    const user = userEvent.setup();
    render(<CreateSmartPlaylistDialog open onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Create playlist' }));
    expect(screen.getByText('Give your playlist a name.')).toBeInTheDocument();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(1);
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('disables submit while creating', () => {
    mocks.create.mockReturnValue({ mutate: mocks.mutate, isPending: true });
    render(<CreateSmartPlaylistDialog open onClose={onClose} />);
    expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled();
  });

  it('closes from Cancel and the Escape key', async () => {
    const user = userEvent.setup();
    render(<CreateSmartPlaylistDialog open onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('starts with a clean form when reopened', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CreateSmartPlaylistDialog open onClose={onClose} />);
    await user.type(screen.getByLabelText('Name'), 'Old');
    rerender(<CreateSmartPlaylistDialog open={false} onClose={onClose} />);
    rerender(<CreateSmartPlaylistDialog open onClose={onClose} />);
    expect(await screen.findByLabelText('Name')).toHaveValue('');
  });
});
