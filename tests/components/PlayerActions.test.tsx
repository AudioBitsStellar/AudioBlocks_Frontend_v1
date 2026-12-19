import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRef } from 'react';
import { PlayerActions } from '@/components/player/PlayerActions';
import type { SleepTimer, SleepTimerOption } from '@/lib/sleepTimer';

vi.mock('@/components/player/SleepTimerMenu', () => ({
  SleepTimerMenu: ({ onCancel, onSelect }: { onCancel: () => void; onSelect: (option: SleepTimerOption) => void }) => (
    <div>
      <button onClick={onCancel}>Cancel</button>
      <button onClick={() => onSelect({ duration: 5 * 60 * 1000, label: '5m' })}>5m</button>
    </div>
  ),
}));

vi.mock('@/components/player/VolumeControl', () => ({
  VolumeControl: ({ volume, isMuted, onVolumeChange, onToggleMute }: any) => (
    <div>
      <input
        type="range"
        value={volume}
        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
        aria-label="Volume control"
      />
      <button onClick={onToggleMute} aria-label={isMuted ? 'Unmute' : 'Mute'}>
        {isMuted ? 'Unmuted' : 'Mute'}
      </button>
    </div>
  ),
}));

describe('PlayerActions (#1035)', () => {
  const mockFunctions = {
    onOpenComments: vi.fn(),
    onNormalizeAudioChange: vi.fn(),
    onGaplessChange: vi.fn(),
    onPlaybackSpeedChange: vi.fn(),
    onVolumeChange: vi.fn(),
    onToggleMute: vi.fn(),
    onSelectSleepTimer: vi.fn(),
    onCancelSleepTimer: vi.fn(),
  };

  const defaultProps = {
    commentsExpanded: false,
    commentsPanelId: 'comments-panel',
    commentsTriggerRef: createRef<HTMLButtonElement>(),
    normalizeAudio: false,
    gapless: true,
    playbackSpeed: 1,
    volume: 1,
    isMuted: false,
    sleepTimer: null as SleepTimer | null,
    streamQuality: 'High',
    ...mockFunctions,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render all action buttons', () => {
      render(<PlayerActions {...defaultProps} />);
      expect(screen.getByLabelText('Comments')).toBeInTheDocument();
      expect(screen.getByLabelText('Add to playlist')).toBeInTheDocument();
      expect(screen.getByLabelText('Like')).toBeInTheDocument();
      expect(screen.getByLabelText('Enable audio normalization')).toBeInTheDocument();
      expect(screen.getByLabelText('Enable gapless playback')).toBeInTheDocument();
    });

    it('should display current playback speed', () => {
      render(<PlayerActions {...defaultProps} playbackSpeed={1.5} />);
      expect(screen.getByLabelText('Playback speed: 1.5x')).toHaveTextContent('1.5x');
    });

    it('should render volume control', () => {
      render(<PlayerActions {...defaultProps} />);
      expect(screen.getByLabelText('Volume control')).toBeInTheDocument();
    });
  });

  describe('comments button interaction', () => {
    it('should call onOpenComments when comments button is clicked', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.click(screen.getByLabelText('Comments'));
      expect(mockFunctions.onOpenComments).toHaveBeenCalledOnce();
    });

    it('should have correct aria attributes for comments button', () => {
      render(<PlayerActions {...defaultProps} commentsExpanded={true} />);
      const commentsButton = screen.getByLabelText('Comments');
      expect(commentsButton).toHaveAttribute('aria-expanded', 'true');
      expect(commentsButton).toHaveAttribute('aria-controls', 'comments-panel');
      expect(commentsButton).toHaveAttribute('aria-haspopup', 'dialog');
    });
  });

  describe('audio normalization toggle', () => {
    it('should show disabled label when normalizeAudio is false', () => {
      render(<PlayerActions {...defaultProps} normalizeAudio={false} />);
      expect(screen.getByLabelText('Enable audio normalization')).toBeInTheDocument();
    });

    it('should show enabled label when normalizeAudio is true', () => {
      render(<PlayerActions {...defaultProps} normalizeAudio={true} />);
      expect(screen.getByLabelText('Disable audio normalization')).toBeInTheDocument();
    });

    it('should toggle audio normalization', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} normalizeAudio={false} />);
      await user.click(screen.getByLabelText('Enable audio normalization'));
      expect(mockFunctions.onNormalizeAudioChange).toHaveBeenCalledWith(true);
    });

    it('should have aria-pressed attribute', () => {
      render(<PlayerActions {...defaultProps} normalizeAudio={true} />);
      expect(screen.getByLabelText('Disable audio normalization')).toHaveAttribute(
        'aria-pressed',
        'true'
      );
    });
  });

  describe('gapless playback toggle', () => {
    it('should show disabled label when gapless is false', () => {
      render(<PlayerActions {...defaultProps} gapless={false} />);
      expect(screen.getByLabelText('Enable gapless playback')).toBeInTheDocument();
    });

    it('should show enabled label when gapless is true', () => {
      render(<PlayerActions {...defaultProps} gapless={true} />);
      expect(screen.getByLabelText('Disable gapless playback')).toBeInTheDocument();
    });

    it('should toggle gapless playback', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} gapless={true} />);
      await user.click(screen.getByLabelText('Disable gapless playback'));
      expect(mockFunctions.onGaplessChange).toHaveBeenCalledWith(false);
    });

    it('should have aria-pressed attribute', () => {
      render(<PlayerActions {...defaultProps} gapless={false} />);
      expect(screen.getByLabelText('Enable gapless playback')).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('playback speed menu', () => {
    it('should not show speed menu initially', () => {
      render(<PlayerActions {...defaultProps} />);
      expect(screen.queryByText('0.5x')).not.toBeInTheDocument();
    });

    it('should open speed menu when speed button is clicked', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.click(screen.getByLabelText('Playback speed: 1x'));
      expect(screen.getByText('0.5x')).toBeInTheDocument();
      expect(screen.getByText('2x')).toBeInTheDocument();
    });

    it('should change playback speed when menu option is clicked', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.click(screen.getByLabelText('Playback speed: 1x'));
      await user.click(screen.getByText('1.5x'));
      expect(mockFunctions.onPlaybackSpeedChange).toHaveBeenCalledWith(1.5);
    });

    it('should close speed menu after selecting speed', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.click(screen.getByLabelText('Playback speed: 1x'));
      expect(screen.getByText('0.5x')).toBeInTheDocument();
      await user.click(screen.getByText('1.5x'));
      expect(screen.queryByText('0.5x')).not.toBeInTheDocument();
    });

    it('should highlight current playback speed', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} playbackSpeed={1.25} />);
      await user.click(screen.getByLabelText('Playback speed: 1.25x'));
      const currentSpeed = screen.getByText('1.25x');
      expect(currentSpeed).toHaveClass('text-[#D2045B]');
      expect(currentSpeed).toHaveClass('font-bold');
    });

    it('should close menu on Escape key', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.click(screen.getByLabelText('Playback speed: 1x'));
      expect(screen.getByText('0.5x')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByText('0.5x')).not.toBeInTheDocument();
    });
  });

  describe('more menu', () => {
    it('should show streaming quality in more menu', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} streamQuality="Ultra HD" />);
      await user.click(screen.getByLabelText('More options'));
      expect(screen.getByText('Ultra HD')).toBeInTheDocument();
    });

    it('should indicate sleep timer status with color', async () => {
      const user = userEvent.setup();
      const sleepTimer: SleepTimer = { duration: 5 * 60 * 1000, label: '5m' };
      render(<PlayerActions {...defaultProps} sleepTimer={sleepTimer} />);
      const moreButton = screen.getByLabelText('More options');
      expect(moreButton).toHaveClass('text-pink-500');
    });

    it('should not highlight more button when no sleep timer', () => {
      render(<PlayerActions {...defaultProps} sleepTimer={null} />);
      const moreButton = screen.getByLabelText('More options');
      expect(moreButton).toHaveClass('text-white');
      expect(moreButton).not.toHaveClass('text-pink-500');
    });

    it('should close menu on Escape key', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.click(screen.getByLabelText('More options'));
      expect(screen.getByText('High')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByText('High')).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should navigate buttons with keyboard', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      await user.tab();
      expect(screen.getByLabelText('Comments')).toHaveFocus();
    });

    it('should have proper aria labels for all interactive elements', () => {
      render(<PlayerActions {...defaultProps} />);
      expect(screen.getByLabelText('Comments')).toHaveAttribute('aria-label', 'Comments');
      expect(screen.getByLabelText('Add to playlist')).toHaveAttribute('aria-label', 'Add to playlist');
      expect(screen.getByLabelText('Like')).toHaveAttribute('aria-label', 'Like');
    });

    it('should have aria-expanded on speed button', async () => {
      const user = userEvent.setup();
      render(<PlayerActions {...defaultProps} />);
      const speedButton = screen.getByLabelText('Playback speed: 1x');
      expect(speedButton).toHaveAttribute('aria-expanded', 'false');
      await user.click(speedButton);
      expect(speedButton).toHaveAttribute('aria-expanded', 'true');
    });
  });
});
