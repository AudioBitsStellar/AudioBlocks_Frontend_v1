import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SentryErrorBoundary from './SentryErrorBoundary';

const sentryMock = vi.hoisted(() => ({
  lastEventId: vi.fn<() => string | undefined>(),
}));

vi.mock('@sentry/nextjs', async () => {
  const React = await import('react');

  return {
    lastEventId: sentryMock.lastEventId,
    withErrorBoundary: (Component: React.ComponentType<any>, options: { fallback: React.ReactNode }) =>
      class MockErrorBoundary extends React.Component<
        Record<string, unknown>,
        { hasError: boolean }
      > {
        state = { hasError: false };

        static getDerivedStateFromError() {
          return { hasError: true };
        }

        render() {
          return this.state.hasError
            ? options.fallback
            : React.createElement(Component, this.props);
        }
      },
  };
});

describe('SentryErrorBoundary', () => {
  beforeEach(() => {
    sentryMock.lastEventId.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders its children when there is no error', () => {
    render(
      <SentryErrorBoundary>
        <main>Application content</main>
      </SentryErrorBoundary>
    );

    expect(screen.getByRole('main')).toHaveTextContent('Application content');
    expect(screen.queryByRole('heading', { name: /something went wrong/i })).not.toBeInTheDocument();
  });

  it('passes through loading content while children are loading', () => {
    render(
      <SentryErrorBoundary>
        <div role="status">Loading…</div>
      </SentryErrorBoundary>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('renders no fallback when there are no children', () => {
    render(<SentryErrorBoundary>{null}</SentryErrorBoundary>);

    expect(screen.queryByRole('heading', { name: /something went wrong/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /go home/i })).not.toBeInTheDocument();
  });

  it('shows an error message and Sentry reference when a child throws', () => {
    sentryMock.lastEventId.mockReturnValue('event-123');
    vi.spyOn(console, 'error').mockImplementation(() => {});

    function BrokenChild() {
      throw new Error('render failed');
    }

    render(
      <SentryErrorBoundary>
        <BrokenChild />
      </SentryErrorBoundary>
    );

    expect(screen.getByRole('heading', { name: 'Oops! Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText(/we've been notified about this error/i)).toBeInTheDocument();
    expect(screen.getByText('Reference: event-123')).toBeInTheDocument();
  });

  it('omits the reference when Sentry has no event ID and keeps Go Home keyboard accessible', async () => {
    sentryMock.lastEventId.mockReturnValue(undefined);
    vi.spyOn(console, 'error').mockImplementation(() => {});

    function BrokenChild() {
      throw new Error('render failed');
    }

    render(
      <SentryErrorBoundary>
        <BrokenChild />
      </SentryErrorBoundary>
    );

    expect(screen.queryByText(/reference:/i)).not.toBeInTheDocument();

    const user = userEvent.setup();
    const homeButton = screen.getByRole('button', { name: 'Go Home' });
    await user.tab();

    expect(homeButton).toHaveFocus();

    const fakeLocation = { href: 'about:blank' };
    const fakeWindow = Object.create(window);
    Object.defineProperty(fakeWindow, 'location', { value: fakeLocation });
    vi.stubGlobal('window', fakeWindow);

    await user.keyboard('{Enter}');

    expect(fakeLocation.href).toBe('/');
  });
});