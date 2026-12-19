import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProgressBar, type ProgressBarProps } from '@/components/player/ProgressBar';
import React from 'react';

describe('ProgressBar Component (#1038)', () => {
  let audioRef: React.RefObject<HTMLAudioElement | null>;
  const defaultProps: ProgressBarProps = {
    audioRef: { current: null },
    duration: 120,
    isPlaying: false,
    resetKey: 'initial',
  };

  beforeEach(() => {
    audioRef = React.createRef<HTMLAudioElement>();
  });

  describe('rendering', () => {
    it('renders the progress bar with time display', () => {
      render(<ProgressBar {...defaultProps} />);

      expect(screen.getByRole('slider')).toBeInTheDocument();
      expect(screen.getByText('0:00')).toBeInTheDocument();
      expect(screen.getByText('2:00')).toBeInTheDocument();
    });

    it('renders with proper accessibility attributes', () => {
      render(<ProgressBar {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-label', 'Track position');
      expect(slider).toHaveAttribute('aria-valuemin', '0');
      expect(slider).toHaveAttribute('aria-valuemax', '120');
      expect(slider).toHaveAttribute('aria-valuenow', '0');
    });

    it('displays duration in correct time format', () => {
      render(<ProgressBar {...defaultProps} duration={3661} />);

      expect(screen.getByText('61:01')).toBeInTheDocument();
    });
  });

  describe('state management', () => {
    it('initializes at 0:00', () => {
      render(<ProgressBar {...defaultProps} />);

      const slider = screen.getByRole('slider') as HTMLInputElement;
      expect(slider.value).toBe('0');
    });

    it('resets to 0:00 when resetKey changes', () => {
      const { rerender } = render(<ProgressBar {...defaultProps} resetKey="track1" />);

      rerender(<ProgressBar {...defaultProps} resetKey="track2" />);

      expect(screen.getByText('0:00')).toBeInTheDocument();
      const slider = screen.getByRole('slider') as HTMLInputElement;
      expect(slider.value).toBe('0');
    });

    it('handles seeking by range input change', () => {
      const mockAudio = document.createElement('audio');
      const audioRef = React.createRef<HTMLAudioElement>();
      audioRef.current = mockAudio;

      render(<ProgressBar {...defaultProps} audioRef={audioRef} />);

      const slider = screen.getByRole('slider') as HTMLInputElement;
      fireEvent.change(slider, { target: { value: '30' } });

      expect(mockAudio.currentTime).toBe(30);
    });
  });

  describe('interactions', () => {
    it('handles pointer down to start scrubbing', () => {
      const mockAudio = document.createElement('audio');
      mockAudio.volume = 1;
      const audioRef = React.createRef<HTMLAudioElement>();
      audioRef.current = mockAudio;

      render(<ProgressBar {...defaultProps} audioRef={audioRef} />);

      const progressBarDiv = screen.getByRole('slider').parentElement;
      if (progressBarDiv) {
        fireEvent.pointerDown(progressBarDiv);
      }
    });

    it('shows tooltip on hover with preview time', () => {
      render(<ProgressBar {...defaultProps} />);

      const progressBarDiv = screen.getByRole('slider').parentElement;
      if (progressBarDiv) {
        fireEvent.pointerMove(progressBarDiv, { clientX: 50 });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      }
    });

    it('hides tooltip when leaving progress bar', () => {
      render(<ProgressBar {...defaultProps} />);

      const progressBarDiv = screen.getByRole('slider').parentElement;
      if (progressBarDiv) {
        fireEvent.pointerMove(progressBarDiv, { clientX: 50 });
        fireEvent.pointerLeave(progressBarDiv);

        const tooltips = screen.queryAllByRole('tooltip');
        expect(tooltips.length).toBe(0);
      }
    });
  });

  describe('accessibility', () => {
    it('provides accessible time format in aria-valuetext', () => {
      render(<ProgressBar {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('of'));
    });

    it('supports keyboard navigation (ArrowRight/ArrowLeft)', () => {
      render(<ProgressBar {...defaultProps} />);

      const slider = screen.getByRole('slider') as HTMLInputElement;
      const initialValue = slider.value;

      fireEvent.keyDown(slider, { key: 'ArrowRight' });
      expect(slider.value).not.toBe(initialValue);
    });

    it('updates aria attributes when value changes', () => {
      render(<ProgressBar {...defaultProps} />);

      const slider = screen.getByRole('slider');
      fireEvent.change(slider, { target: { value: '60' } });

      expect(slider).toHaveAttribute('aria-valuenow', '60');
    });
  });

  describe('edge cases', () => {
    it('handles 0 duration gracefully', () => {
      render(<ProgressBar {...defaultProps} duration={0} />);

      expect(screen.getByRole('slider')).toHaveAttribute('aria-valuemax', '0');
      expect(screen.getByText('0:00')).toBeInTheDocument();
    });

    it('handles seeking beyond duration', () => {
      const mockAudio = document.createElement('audio');
      const audioRef = React.createRef<HTMLAudioElement>();
      audioRef.current = mockAudio;

      render(<ProgressBar {...defaultProps} duration={60} audioRef={audioRef} />);

      const slider = screen.getByRole('slider') as HTMLInputElement;
      fireEvent.change(slider, { target: { value: '120' } });

      expect(mockAudio.currentTime).toBe(120);
    });

    it('formats single-digit seconds with leading zero', () => {
      render(<ProgressBar {...defaultProps} />);

      const slider = screen.getByRole('slider') as HTMLInputElement;
      fireEvent.change(slider, { target: { value: '5' } });

      expect(screen.getByText('0:05')).toBeInTheDocument();
    });
  });
});
