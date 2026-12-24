import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import GoToTopButton from '@/components/common/home/GoToTopButton';

describe('GoToTopButton (#1015)', () => {
  const originalScrollY = window.scrollY;

  beforeEach(() => {
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 0,
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: originalScrollY,
    });
  });

  it('does not render button when scroll position is 0', () => {
    render(<GoToTopButton />);
    expect(screen.queryByRole('button', { name: 'Scroll to top' })).not.toBeInTheDocument();
  });

  it('does not render button when scroll position is less than 200px', () => {
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 150,
    });
    render(<GoToTopButton />);
    expect(screen.queryByRole('button', { name: 'Scroll to top' })).not.toBeInTheDocument();
  });

  it('renders button when scroll position is exactly 200px', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 200,
    });

    fireEvent.scroll(window, { y: 200 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });
  });

  it('renders button when scroll position exceeds 200px', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });

    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });
  });

  it('hides button when scrolling back to top', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 100,
    });
    fireEvent.scroll(window, { y: 100 });

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Scroll to top' })).not.toBeInTheDocument();
    });
  });

  it('calls window.scrollTo with correct parameters on click', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo');

    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });

    const button = screen.getByRole('button', { name: 'Scroll to top' });
    await userEvent.setup().click(button);

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollToSpy.mockRestore();
  });

  it('button has correct accessibility label', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button).toHaveAttribute('aria-label', 'Scroll to top');
    });
  });

  it('button has correct styling classes', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button.className).toContain('fixed');
      expect(button.className).toContain('bottom-6');
      expect(button.className).toContain('right-6');
      expect(button.className).toContain('z-50');
      expect(button.className).toContain('rounded-full');
    });
  });

  it('button has gradient background', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button.className).toContain('bg-gradient-to-r');
    });
  });

  it('renders ArrowUp icon inside button', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button).toBeInTheDocument();
      const svg = button.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });
  });

  it('adds and removes scroll event listener on mount/unmount', () => {
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = render(<GoToTopButton />);

    expect(addEventListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function));

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function));

    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it('removes scroll listener on unmount to prevent memory leaks', () => {
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = render(<GoToTopButton />);
    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function));

    removeEventListenerSpy.mockRestore();
  });

  it('button is not visible in initial render', () => {
    const { container } = render(<GoToTopButton />);
    expect(container.querySelector('button')).not.toBeInTheDocument();
  });

  it('supports keyboard activation', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo');
    const user = userEvent.setup();

    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });

    const button = screen.getByRole('button', { name: 'Scroll to top' });
    await user.keyboard('{Enter}');

    expect(scrollToSpy).toHaveBeenCalled();
    scrollToSpy.mockRestore();
  });

  it('button has hover effect with scale transformation', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button.className).toContain('hover:scale-110');
    });
  });

  it('button has shadow styling', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button.className).toContain('shadow-lg');
    });
  });

  it('renders correctly multiple times on scroll events', async () => {
    render(<GoToTopButton />);

    // First scroll
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 300,
    });
    fireEvent.scroll(window, { y: 300 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });

    // Scroll more
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 1000,
    });
    fireEvent.scroll(window, { y: 1000 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scroll to top' })).toBeInTheDocument();
    });
  });

  it('button type is button, not submit', async () => {
    render(<GoToTopButton />);

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 500,
    });
    fireEvent.scroll(window, { y: 500 });

    await waitFor(() => {
      const button = screen.getByRole('button', { name: 'Scroll to top' });
      expect(button).toHaveAttribute('type', 'button');
    });
  });
});
