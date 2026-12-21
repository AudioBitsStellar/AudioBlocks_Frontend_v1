import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FullScreenPlayer } from '@/components/common/FullScreenPlayer';

const { mockUseAudioBuffer } = vi.hoisted(() => ({
  mockUseAudioBuffer: vi.fn(() => ({ buffer: null })),
}));

vi.mock('next/image', () => ({
  default: ({ src, alt, fill: _fill, ...rest }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={String(alt)} src={typeof src === 'string' ? src : ''} {...rest} />
  ),
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({
      children,
      animate: _animate,
      exit: _exit,
      initial: _initial,
      transition: _transition,
      drag: _drag,
      dragConstraints: _dragConstraints,
      onDragEnd: _onDragEnd,
      ...rest
    }: Record<string, unknown>) => <div {...rest}>{children as React.ReactNode}</div>,
  },
}));

vi.mock('@/hooks/useAudioBuffer', () => ({
  useAudioBuffer: () => mockUseAudioBuffer(),
}));

vi.mock('@/components/AudioVisualizer', () => ({
  AudioVisualizer: () => <div data-testid="audio-visualizer" />,
}));

const renderPlayer = (overrides: Partial<Parameters<typeof FullScreenPlayer>[0]> = {}) =>
  render(
    <FullScreenPlayer
      audioRef={{ current: null }}
      audioSrc="/audio/song.mp3"
      duration={180}
      onClose={vi.fn()}
      title="Test Track"
      artist="Test Artist"
      trackKey="track-1"
      {...overrides}
    />
  );

describe('FullScreenPlayer (#993)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders the track metadata and a close control', () => {
    renderPlayer();

    expect(screen.getByText('Test Track')).toBeInTheDocument();
    expect(screen.getByText('Test Artist')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByAltText('Test Track')).toBeInTheDocument();
  });

  it('falls back to Now Playing with the placeholder cover when metadata is missing', () => {
    renderPlayer({ title: undefined, artist: undefined, cover: undefined });

    expect(screen.getByText('Now Playing')).toBeInTheDocument();
    expect(screen.queryByText('Test Artist')).not.toBeInTheDocument();
    expect(screen.getByAltText('Now playing')).toHaveAttribute(
      'src',
      '/placeholder-cover.svg'
    );
  });

  it('closes from the close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderPlayer({ onClose });
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes with the keyboard', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderPlayer({ onClose });
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps playing the waveform when no audio buffer could be decoded', () => {
    mockUseAudioBuffer.mockReturnValue({ buffer: null });

    renderPlayer();

    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByText('Test Track')).toBeInTheDocument();
  });

  it('toggles the visualizer from the overflow menu', async () => {
    const user = userEvent.setup();
    renderPlayer();

    expect(screen.getByTestId('audio-visualizer')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Player menu' }));
    const toggle = screen.getByRole('button', { name: /Visualizer/i });
    expect(toggle).toHaveTextContent('Visualizer On');

    await user.click(toggle);
    expect(screen.queryByTestId('audio-visualizer')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Player menu' }));
    expect(screen.getByRole('button', { name: /Visualizer/i })).toHaveTextContent(
      'Visualizer Off'
    );
  });

  it('starts with the visualizer off when the saved preference says so', () => {
    localStorage.setItem('visualizer-enabled', 'false');

    renderPlayer();

    expect(screen.queryByTestId('audio-visualizer')).not.toBeInTheDocument();
  });

  it('hides the sleep timer controls until handlers are provided', () => {
    renderPlayer();

    expect(screen.queryByRole('button', { name: /minutes/i })).not.toBeInTheDocument();
  });

  it('reports a sleep timer choice back to the player', async () => {
    const user = userEvent.setup();
    const onSelectSleepTimer = vi.fn();

    renderPlayer({ onSelectSleepTimer, onCancelSleepTimer: vi.fn() });
    await user.click(screen.getByRole('button', { name: 'Player menu' }));

    await user.click(screen.getByRole('button', { name: '15 minutes' }));
    expect(onSelectSleepTimer).toHaveBeenCalledWith({ kind: 'duration', minutes: 15 });
  });

  it('shows on-chain provenance only when mint data is supplied', () => {
    const { rerender } = renderPlayer();

    expect(screen.queryByTestId('on-chain-status')).not.toBeInTheDocument();

    rerender(
      <FullScreenPlayer
        audioRef={{ current: null }}
        audioSrc="/audio/song.mp3"
        duration={180}
        onClose={vi.fn()}
        title="Test Track"
        trackKey="track-1"
        onChain={{ mintStatus: 'not_minted' }}
      />
    );
    expect(screen.getByTestId('on-chain-status')).toHaveTextContent('Not minted');
  });
});
