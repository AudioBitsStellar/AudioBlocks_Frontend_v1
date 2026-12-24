import { createRef } from 'react';
import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerModals } from '@/components/player/PlayerModals';

vi.mock('@/components/common/dashboard/Comment', () => ({
  default: ({ id, trackId, onClose }: { id: string; trackId: string; onClose: () => void }) => (
    <section aria-label="Comments" data-track={trackId} id={id}>
      <button onClick={onClose}>Close comments</button>
    </section>
  ),
}));
vi.mock('@/components/common/FullScreenPlayer', () => ({
  FullScreenPlayer: (props: {
    title?: string;
    artist?: string;
    audioSrc: string;
    onClose: () => void;
    onCancelSleepTimer: () => void;
  }) => (
    <section aria-label="Full screen player" data-src={props.audioSrc}>
      <p>{`${props.title ?? 'No title'} by ${props.artist ?? 'nobody'}`}</p>
      <button onClick={props.onClose}>Exit full screen</button>
      <button onClick={props.onCancelSleepTimer}>Cancel timer</button>
    </section>
  ),
}));

describe('PlayerModals (#1037)', () => {
  const callbacks = {
    onCloseComments: vi.fn(),
    onCloseFullScreen: vi.fn(),
    onCancelSleepTimer: vi.fn(),
    onSelectSleepTimer: vi.fn(),
  };
  const renderModals = (props: Partial<ComponentProps<typeof PlayerModals>> = {}) =>
    render(
      <PlayerModals
        audioRef={createRef<HTMLAudioElement>()}
        commentPanelId="comments"
        coverSrc="/cover.png"
        currentTrack={{ title: 'Song', artist: 'Ada' }}
        duration={120}
        isFullScreen={false}
        showComments={false}
        streamUrl="/song.mp3"
        trackId="t1"
        {...callbacks}
        {...props}
      />
    );

  beforeEach(() => vi.clearAllMocks());

  it('renders nothing when both modals are closed', () => {
    const { container } = renderModals();
    expect(container).toBeEmptyDOMElement();
  });

  it('loads the comment panel for the track and closes it from the keyboard', async () => {
    const user = userEvent.setup();
    renderModals({ showComments: true });
    const panel = await screen.findByRole('region', { name: 'Comments' });
    expect(panel).toHaveAttribute('id', 'comments');
    expect(panel).toHaveAttribute('data-track', 't1');
    await user.tab();
    await user.keyboard('{Enter}');
    expect(callbacks.onCloseComments).toHaveBeenCalledTimes(1);
  });

  it('passes the track to the full screen player and wires its callbacks', async () => {
    const user = userEvent.setup();
    renderModals({ isFullScreen: true });
    expect(screen.getByRole('region', { name: 'Full screen player' })).toHaveAttribute(
      'data-src',
      '/song.mp3'
    );
    expect(screen.getByText('Song by Ada')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Exit full screen' }));
    await user.click(screen.getByRole('button', { name: 'Cancel timer' }));
    expect(callbacks.onCloseFullScreen).toHaveBeenCalledTimes(1);
    expect(callbacks.onCancelSleepTimer).toHaveBeenCalledTimes(1);
  });

  it('opens full screen without a current track', () => {
    renderModals({ isFullScreen: true, currentTrack: undefined });
    expect(screen.getByText('No title by nobody')).toBeInTheDocument();
  });
});
