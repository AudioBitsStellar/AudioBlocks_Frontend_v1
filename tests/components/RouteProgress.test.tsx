/* eslint-disable @next/next/no-html-link-for-pages */
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RouteProgress from '@/components/ui/RouteProgress';

const mockUsePathname = vi.fn(() => '/');
const mockUseSearchParams = vi.fn(() => new URLSearchParams());

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
  useSearchParams: () => mockUseSearchParams(),
}));

describe('RouteProgress', () => {
  const preventJsdomNavigation = (event: MouseEvent) => {
    event.preventDefault();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    mockUsePathname.mockReturnValue('/');
    mockUseSearchParams.mockReturnValue(new URLSearchParams());
    window.history.replaceState({}, '', '/');
    window.addEventListener('click', preventJsdomNavigation);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
  });

  afterEach(() => {
    window.removeEventListener('click', preventJsdomNavigation);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function getProgressBar(container: HTMLElement) {
    const bar = container.querySelector('[aria-hidden="true"]');
    if (!(bar instanceof HTMLElement)) {
      throw new Error('RouteProgress bar element not found');
    }
    return bar;
  }

  it('renders hidden at 0% width initially', () => {
    const { container } = render(<RouteProgress />);
    const bar = getProgressBar(container);

    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar).toHaveStyle({
      width: '0%',
      opacity: '0',
      visibility: 'hidden',
    });
  });

  it('shows progress bar after start delay on internal link click and completes on route change', () => {
    const { container, rerender } = render(
      <>
        <RouteProgress />
        <a href="/explore">Explore</a>
      </>
    );

    const bar = getProgressBar(container);
    const link = container.querySelector('a')!;

    fireEvent.click(link);

    // Still hidden before the 200ms start delay
    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(bar).toHaveStyle({ opacity: '0', visibility: 'hidden', width: '0%' });

    // Visible and at 70% after 200ms + rAF
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(bar).toHaveStyle({ opacity: '1', visibility: 'visible', width: '70%' });

    // Route change completes the bar to 100%, then hides after 300ms
    mockUsePathname.mockReturnValue('/explore');
    rerender(
      <>
        <RouteProgress />
        <a href="/explore">Explore</a>
      </>
    );

    expect(bar).toHaveStyle({ width: '100%' });

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(bar).toHaveStyle({ opacity: '0', visibility: 'hidden', width: '0%' });
  });

  it('completes when searchParams change', () => {
    const { container, rerender } = render(
      <>
        <RouteProgress />
        <a href="/?tab=trending">Trending</a>
      </>
    );

    const bar = getProgressBar(container);
    fireEvent.click(container.querySelector('a')!);

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(bar).toHaveStyle({ opacity: '1', width: '70%' });

    mockUseSearchParams.mockReturnValue(new URLSearchParams('tab=trending'));
    rerender(
      <>
        <RouteProgress />
        <a href="/?tab=trending">Trending</a>
      </>
    );

    expect(bar).toHaveStyle({ width: '100%' });

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(bar).toHaveStyle({ opacity: '0', width: '0%' });
  });

  it('starts progress on window popstate event', () => {
    const { container } = render(<RouteProgress />);
    const bar = getProgressBar(container);

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      vi.advanceTimersByTime(200);
    });

    expect(bar).toHaveStyle({ opacity: '1', visibility: 'visible', width: '70%' });
  });

  it('ignores external, hash, mailto, tel, download, _blank, same-url, and modified clicks', () => {
    const { container } = render(
      <>
        <RouteProgress />
        <a href="https://external.example.com/page">External</a>
        <a href="#section">Hash</a>
        <a href="mailto:test@example.com">Mail</a>
        <a href="tel:+123456789">Tel</a>
        <a download href="/file.mp3">
          Download
        </a>
        <a href="/new-tab" rel="noreferrer" target="_blank">
          New Tab
        </a>
        <a href="/">Same URL</a>
        <a href="/modified">Modified</a>
      </>
    );

    const bar = getProgressBar(container);
    const links = Array.from(container.querySelectorAll('a'));

    // Normal clicks on ignored link types
    for (const link of links.slice(0, 7)) {
      fireEvent.click(link);
      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(bar, `Failed on link: ${link.getAttribute('href')}`).toHaveStyle({
        opacity: '0',
        visibility: 'hidden',
        width: '0%',
      });
    }

    // Modified / non-primary clicks on valid internal link
    const modifiedLink = links[7];
    fireEvent.click(modifiedLink, { ctrlKey: true });
    fireEvent.click(modifiedLink, { metaKey: true });
    fireEvent.click(modifiedLink, { shiftKey: true });
    fireEvent.click(modifiedLink, { altKey: true });
    modifiedLink.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 })
    );

    // Prevented click
    const preventedEvent = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    preventedEvent.preventDefault();
    modifiedLink.dispatchEvent(preventedEvent);

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(bar).toHaveStyle({ opacity: '0', visibility: 'hidden', width: '0%' });
  });

  it('cleans up event listeners and pending timers on unmount', () => {
    const removeDocListener = vi.spyOn(document, 'removeEventListener');
    const removeWinListener = vi.spyOn(window, 'removeEventListener');

    const { container, unmount } = render(
      <>
        <RouteProgress />
        <a href="/cleanup">Cleanup</a>
      </>
    );

    fireEvent.click(container.querySelector('a')!);
    unmount();

    expect(removeDocListener).toHaveBeenCalledWith('click', expect.any(Function));
    expect(removeWinListener).toHaveBeenCalledWith('popstate', expect.any(Function));

    // Advancing timers after unmount should not throw
    act(() => {
      vi.advanceTimersByTime(500);
    });
  });
});
