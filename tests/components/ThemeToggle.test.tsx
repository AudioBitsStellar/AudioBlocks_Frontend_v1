import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ThemeProvider } from '@/context/ThemeProvider';

const STORAGE_KEY = 'theme-preference';

function stubMatchMedia(matches = false) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function renderToggle(defaultTheme: 'light' | 'dark' | 'system' = 'system') {
  return render(
    <ThemeProvider defaultTheme={defaultTheme} storageKey={STORAGE_KEY}>
      <ThemeToggle />
    </ThemeProvider>
  );
}

function toggleIconClass(container: HTMLElement) {
  return container.querySelector('button svg')?.getAttribute('class') ?? '';
}

describe('ThemeToggle (#984)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
    stubMatchMedia();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.classList.remove('light', 'dark');
  });

  it('renders an accessible toggle button once mounted', () => {
    renderToggle();

    const button = screen.getByRole('button', { name: 'Toggle theme' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('type', 'button');
  });

  it('shows the system icon by default', () => {
    const { container } = renderToggle();

    expect(toggleIconClass(container)).toContain('lucide-monitor');
  });

  it('cycles system -> light -> dark -> system and persists each choice', async () => {
    const user = userEvent.setup();
    const { container } = renderToggle();
    const button = screen.getByRole('button', { name: 'Toggle theme' });

    await user.click(button);
    expect(toggleIconClass(container)).toContain('lucide-sun');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');
    expect(document.documentElement).toHaveClass('light');

    await user.click(button);
    expect(toggleIconClass(container)).toContain('lucide-moon');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');

    await user.click(button);
    expect(toggleIconClass(container)).toContain('lucide-monitor');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('system');
  });

  it('wraps from dark back to system', async () => {
    const user = userEvent.setup();
    const { container } = renderToggle('dark');

    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(toggleIconClass(container)).toContain('lucide-monitor');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('system');
  });

  it('restores a persisted theme on mount', async () => {
    localStorage.setItem(STORAGE_KEY, 'dark');
    const { container } = renderToggle();

    await waitFor(() => expect(toggleIconClass(container)).toContain('lucide-moon'));
    expect(document.documentElement).toHaveClass('dark');
  });

  it('is keyboard operable with Enter and Space', async () => {
    const user = userEvent.setup();
    renderToggle();

    await user.tab();
    const button = screen.getByRole('button', { name: 'Toggle theme' });
    expect(button).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');

    await user.keyboard(' ');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
  });
});
