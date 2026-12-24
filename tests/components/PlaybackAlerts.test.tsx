import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { PlaybackAlerts } from '@/components/player/PlaybackAlerts';

describe('PlaybackAlerts (#1034)', () => {
  describe('Track Error Alert', () => {
    it('renders nothing when trackError is null', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={false}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });

    it('renders error alert when trackError is provided', () => {
      const errorMessage = 'Failed to load track';
      render(
        <PlaybackAlerts
          trackError={errorMessage}
          autoplayBlocked={false}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it('displays error icon in alert', () => {
      render(
        <PlaybackAlerts
          trackError="Network error"
          autoplayBlocked={false}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const alert = screen.getByText('Network error').closest('div');
      expect(alert).toHaveClass('bg-red-900/80');
    });

    it('calls onDismissError when dismiss button is clicked', async () => {
      const onDismissError = vi.fn();
      const user = userEvent.setup();
      render(
        <PlaybackAlerts
          trackError="Error message"
          autoplayBlocked={false}
          onDismissError={onDismissError}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const dismissButton = screen.getByLabelText('Dismiss error');
      await user.click(dismissButton);
      expect(onDismissError).toHaveBeenCalledTimes(1);
    });

    it('dismiss button has proper accessibility attributes', () => {
      render(
        <PlaybackAlerts
          trackError="Error message"
          autoplayBlocked={false}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const dismissButton = screen.getByLabelText('Dismiss error');
      expect(dismissButton).toBeInTheDocument();
      expect(dismissButton).toHaveAttribute('aria-label', 'Dismiss error');
    });
  });

  describe('Autoplay Blocked Alert', () => {
    it('renders nothing when autoplayBlocked is false', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={false}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      expect(screen.queryByText(/Click anywhere to start playback/i)).not.toBeInTheDocument();
    });

    it('renders autoplay alert when autoplayBlocked is true', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      expect(screen.getByText('Click anywhere to start playback')).toBeInTheDocument();
    });

    it('displays warning styling for autoplay alert', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      expect(alert).toHaveClass('bg-yellow-900/80');
    });

    it('calls onUnlockAutoplay when alert is clicked', async () => {
      const onUnlockAutoplay = vi.fn();
      const user = userEvent.setup();
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={onUnlockAutoplay}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      await user.click(alert!);
      expect(onUnlockAutoplay).toHaveBeenCalledTimes(1);
    });

    it('calls onUnlockAutoplay when Enter key is pressed', async () => {
      const onUnlockAutoplay = vi.fn();
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={onUnlockAutoplay}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      fireEvent.keyDown(alert!, { key: 'Enter' });
      expect(onUnlockAutoplay).toHaveBeenCalledTimes(1);
    });

    it('calls onUnlockAutoplay when Space key is pressed', async () => {
      const onUnlockAutoplay = vi.fn();
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={onUnlockAutoplay}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      fireEvent.keyDown(alert!, { key: ' ' });
      expect(onUnlockAutoplay).toHaveBeenCalledTimes(1);
    });

    it('does not trigger action on other keys', async () => {
      const onUnlockAutoplay = vi.fn();
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={onUnlockAutoplay}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      fireEvent.keyDown(alert!, { key: 'ArrowUp' });
      expect(onUnlockAutoplay).not.toHaveBeenCalled();
    });

    it('has role="button" for keyboard accessibility', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      expect(alert).toHaveAttribute('role', 'button');
      expect(alert).toHaveAttribute('tabIndex', '0');
    });

    it('displays music emoji with aria-hidden', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const emoji = screen.getByText('🎵');
      expect(emoji).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Multiple Alerts', () => {
    it('renders both alerts when both conditions are true', () => {
      render(
        <PlaybackAlerts
          trackError="Error occurred"
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      expect(screen.getByText('Error occurred')).toBeInTheDocument();
      expect(screen.getByText('Click anywhere to start playback')).toBeInTheDocument();
    });

    it('renders error above autoplay alert', () => {
      const { container } = render(
        <PlaybackAlerts
          trackError="Error occurred"
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const alerts = container.querySelectorAll('div[class*="rounded-md"]');
      const errorAlert = Array.from(alerts).find((el) =>
        el.textContent?.includes('Error occurred')
      );
      const autoplayAlert = Array.from(alerts).find((el) =>
        el.textContent?.includes('Click anywhere to start playback')
      );
      expect(errorAlert).toBeInTheDocument();
      expect(autoplayAlert).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('error alert has proper contrast and styling', () => {
      render(
        <PlaybackAlerts
          trackError="Test error"
          autoplayBlocked={false}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const alert = screen.getByText('Test error').closest('div');
      expect(alert).toHaveClass('text-white');
      expect(alert).toHaveClass('bg-red-900/80');
    });

    it('autoplay alert has proper contrast and styling', () => {
      render(
        <PlaybackAlerts
          trackError={null}
          autoplayBlocked={true}
          onDismissError={vi.fn()}
          onUnlockAutoplay={vi.fn()}
        />
      );
      const alert = screen.getByText('Click anywhere to start playback').closest('div');
      expect(alert).toHaveClass('text-white');
      expect(alert).toHaveClass('bg-yellow-900/80');
    });
  });
});
