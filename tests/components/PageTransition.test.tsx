import type { ReactNode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PageTransition } from '@/components/ui/PageTransition';

const mockUsePathname = vi.fn(() => '/home');

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: { children?: ReactNode; [key: string]: unknown }) => (
      <div data-testid="motion-wrapper" {...props}>
        {children}
      </div>
    ),
  },
}));

type MatchMediaListener = (event: MediaQueryListEvent) => void;

function setupMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<MatchMediaListener>();

  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn((event: string, listener: MatchMediaListener) => {
      if (event === 'change') listeners.add(listener);
    }),
    removeEventListener: vi.fn((event: string, listener: MatchMediaListener) => {
      if (event === 'change') listeners.delete(listener);
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockReturnValue(mediaQueryList),
  });

  return {
    mediaQueryList,
    triggerChange(nextMatches: boolean) {
      matches = nextMatches;
      const event = { matches: nextMatches } as MediaQueryListEvent;
      listeners.forEach((listener) => listener(event));
    },
  };
}

describe('PageTransition', () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue('/home');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children inside a motion wrapper when reduced motion is not preferred', () => {
    setupMatchMedia(false);

    const { container } = render(
      <PageTransition>
        <main>Page content</main>
      </PageTransition>
    );

    expect(screen.getByRole('main')).toHaveTextContent('Page content');
    expect(container.firstElementChild?.tagName).toBe('DIV');
    expect(container.firstElementChild).toContainElement(screen.getByRole('main'));
  });

  it('renders children directly without motion wrapper when prefers-reduced-motion is enabled', () => {
    setupMatchMedia(true);

    const { container } = render(
      <PageTransition>
        <main>Reduced motion content</main>
      </PageTransition>
    );

    const main = screen.getByRole('main');
    expect(main).toHaveTextContent('Reduced motion content');
    expect(container.firstElementChild).toBe(main);
  });

  it('updates rendering when prefers-reduced-motion changes dynamically', () => {
    const { triggerChange } = setupMatchMedia(false);

    const { container } = render(
      <PageTransition>
        <main>Dynamic content</main>
      </PageTransition>
    );

    const main = screen.getByRole('main');
    expect(container.firstElementChild).not.toBe(main);

    act(() => {
      triggerChange(true);
    });

    expect(container.firstElementChild).toBe(screen.getByRole('main'));

    act(() => {
      triggerChange(false);
    });

    expect(container.firstElementChild).not.toBe(screen.getByRole('main'));
  });

  it('updates content when pathname changes', () => {
    setupMatchMedia(false);

    const { rerender } = render(
      <PageTransition>
        <main>Home page</main>
      </PageTransition>
    );

    expect(screen.getByRole('main')).toHaveTextContent('Home page');

    mockUsePathname.mockReturnValue('/explore');
    rerender(
      <PageTransition>
        <main>Explore page</main>
      </PageTransition>
    );

    expect(screen.getByRole('main')).toHaveTextContent('Explore page');
  });

  it('removes the matchMedia change listener on unmount', () => {
    const { mediaQueryList } = setupMatchMedia(false);

    const { unmount } = render(
      <PageTransition>
        <span>Child</span>
      </PageTransition>
    );

    expect(mediaQueryList.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    const registeredHandler = mediaQueryList.addEventListener.mock.calls[0][1];

    unmount();

    expect(mediaQueryList.removeEventListener).toHaveBeenCalledWith('change', registeredHandler);
  });
});
