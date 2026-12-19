import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { KeyboardShortcutsDialog } from '@/components/common/KeyboardShortcutsDialog';

const EXPECTED_SHORTCUTS = [
  { key: 'Space', description: 'Play / Pause' },
  { key: '→', description: 'Next track' },
  { key: '←', description: 'Previous track' },
  { key: 'M', description: 'Mute / Unmute' },
  { key: '+', description: 'Increase volume' },
  { key: '−', description: 'Decrease volume' },
  { key: 'Q', description: 'Open queue' },
  { key: 'S', description: 'Toggle shuffle' },
  { key: 'R', description: 'Toggle repeat' },
  { key: 'Ctrl+?', description: 'Show this help' },
];

describe('KeyboardShortcutsDialog', () => {
  describe('states and rendering', () => {
    it('renders nothing when closed by default', () => {
      const { container } = render(<KeyboardShortcutsDialog />);

      expect(container).toBeEmptyDOMElement();
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('renders the heading, close button, all shortcuts, and footer hint when open', () => {
      render(<KeyboardShortcutsDialog open />);

      expect(screen.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Close dialog' })).toBeInTheDocument();

      for (const { key, description } of EXPECTED_SHORTCUTS) {
        expect(screen.getByText(description)).toBeInTheDocument();
        expect(screen.getAllByText(key).length).toBeGreaterThanOrEqual(1);
      }

      expect(screen.getByText(/anytime to toggle this dialog/i)).toBeInTheDocument();
    });

    it('syncs visibility when the open prop changes', () => {
      const { rerender } = render(<KeyboardShortcutsDialog open={false} />);
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();

      rerender(<KeyboardShortcutsDialog open />);
      expect(screen.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeInTheDocument();

      rerender(<KeyboardShortcutsDialog open={false} />);
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });
  });

  describe('user interactions and keyboard accessibility', () => {
    it('closes and notifies onOpenChange(false) when clicking the Close dialog button', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();

      render(<KeyboardShortcutsDialog open onOpenChange={onOpenChange} />);

      await user.click(screen.getByRole('button', { name: 'Close dialog' }));

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('closes cleanly when onOpenChange is omitted', async () => {
      const user = userEvent.setup();

      render(<KeyboardShortcutsDialog open />);

      await user.click(screen.getByRole('button', { name: 'Close dialog' }));

      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('allows closing via keyboard Tab and Enter on the Close dialog button', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();

      render(<KeyboardShortcutsDialog open onOpenChange={onOpenChange} />);

      await user.tab();
      const closeButton = screen.getByRole('button', { name: 'Close dialog' });
      expect(closeButton).toHaveFocus();

      await user.keyboard('{Enter}');

      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('toggles visibility on Ctrl+? and prevents default browser behavior', () => {
      render(<KeyboardShortcutsDialog />);

      const openEvent = new KeyboardEvent('keydown', {
        key: '?',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      fireEvent(window, openEvent);

      expect(openEvent.defaultPrevented).toBe(true);
      expect(screen.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeInTheDocument();

      const closeEvent = new KeyboardEvent('keydown', {
        key: '?',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      fireEvent(window, closeEvent);

      expect(closeEvent.defaultPrevented).toBe(true);
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('toggles visibility on Meta+? (macOS Cmd+?)', () => {
      render(<KeyboardShortcutsDialog />);

      fireEvent.keyDown(window, { key: '?', metaKey: true });
      expect(screen.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeInTheDocument();

      fireEvent.keyDown(window, { key: '?', metaKey: true });
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('ignores ? without Ctrl/Meta and unrelated keys', () => {
      render(<KeyboardShortcutsDialog />);

      const plainQuestionEvent = new KeyboardEvent('keydown', {
        key: '?',
        bubbles: true,
        cancelable: true,
      });
      fireEvent(window, plainQuestionEvent);

      expect(plainQuestionEvent.defaultPrevented).toBe(false);
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeInTheDocument();
    });

    it('removes the window keydown listener on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
      const { unmount } = render(<KeyboardShortcutsDialog />);

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
      removeEventListenerSpy.mockRestore();
    });
  });
});
