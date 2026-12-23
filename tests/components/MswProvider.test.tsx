import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MswProvider from '@/components/common/MswProvider';

const mockWorkerStart = vi.fn();

vi.mock('@/mocks/browser', () => ({
  worker: {
    start: (...args: unknown[]) => mockWorkerStart(...args),
  },
}));

describe('MswProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe('when API mocking is disabled', () => {
    it('renders children immediately without starting the MSW worker', () => {
      render(
        <MswProvider>
          <main>
            <h1>App Ready</h1>
          </main>
        </MswProvider>
      );

      expect(screen.getByRole('heading', { name: 'App Ready' })).toBeInTheDocument();
      expect(mockWorkerStart).not.toHaveBeenCalled();
    });

    it('treats non-"enabled" env values (e.g. "true") as disabled', () => {
      vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'true');

      render(
        <MswProvider>
          <button type="button">Continue</button>
        </MswProvider>
      );

      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
      expect(mockWorkerStart).not.toHaveBeenCalled();
    });
  });

  describe('when API mocking is enabled', () => {
    it('holds rendering while worker.start is pending, then renders interactive children on resolve', async () => {
      vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'enabled');

      let resolveStart!: () => void;
      mockWorkerStart.mockReturnValue(
        new Promise<void>((resolve) => {
          resolveStart = resolve;
        })
      );

      const onAction = vi.fn();
      const user = userEvent.setup();

      const { container } = render(
        <MswProvider>
          <button type="button" onClick={onAction}>
            Play Track
          </button>
        </MswProvider>
      );

      // Loading/gating state before worker.start settles
      expect(container).toBeEmptyDOMElement();
      expect(screen.queryByRole('button', { name: 'Play Track' })).not.toBeInTheDocument();

      await waitFor(() => {
        expect(mockWorkerStart).toHaveBeenCalledWith({ onUnhandledRequest: 'bypass' });
      });

      resolveStart();

      const button = await screen.findByRole('button', { name: 'Play Track' });
      expect(button).toBeInTheDocument();

      // Verify keyboard accessibility on rendered children
      await user.tab();
      expect(button).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('logs an error and still renders children if worker.start rejects', async () => {
      vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'enabled');

      const startError = new Error('ServiceWorker registration failed');
      mockWorkerStart.mockRejectedValueOnce(startError);
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(
        <MswProvider>
          <p role="status">Fallback Content</p>
        </MswProvider>
      );

      const status = await screen.findByRole('status');
      expect(status).toHaveTextContent('Fallback Content');
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[MSW] Failed to start the mock service worker:',
        startError
      );
    });

    it('handles empty/null children without throwing once ready', async () => {
      vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'enabled');
      mockWorkerStart.mockResolvedValueOnce(undefined);

      const { container } = render(<MswProvider>{null}</MswProvider>);

      await waitFor(() => {
        expect(mockWorkerStart).toHaveBeenCalledTimes(1);
      });
      expect(container).toBeEmptyDOMElement();
    });
  });
});
