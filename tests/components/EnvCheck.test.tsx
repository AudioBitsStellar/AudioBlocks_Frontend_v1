import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EnvCheck from '@/components/EnvCheck';
import { validateEnv } from '@/lib/env';

// EnvCheck's only dependency is the env validator. Mock it so these tests
// never read real environment values, touch the network, or require a wallet.
vi.mock('@/lib/env', () => ({
  validateEnv: vi.fn(),
}));

const mockValidateEnv = vi.mocked(validateEnv);

const validEnv = {
  NEXT_PUBLIC_API_URL: 'http://localhost:4000',
  NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID: 'env-123',
};

describe('EnvCheck', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockValidateEnv.mockReturnValue(validEnv);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates the environment once on mount and renders no loading or error UI', () => {
    const { container } = render(<EnvCheck />);

    expect(mockValidateEnv).toHaveBeenCalledTimes(1);
    // EnvCheck is a side-effect-only component: it always renders null.
    expect(container).toBeEmptyDOMElement();
  });

  it('swallows validation errors instead of crashing the app', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockValidateEnv.mockImplementation(() => {
      throw new Error('Missing required environment variables: NEXT_PUBLIC_API_URL');
    });

    const { container } = render(<EnvCheck />);

    expect(mockValidateEnv).toHaveBeenCalledTimes(1);
    // The thrown error is caught, so the surrounding layout keeps rendering.
    expect(container).toBeEmptyDOMElement();
    // validateEnv already logs the failure; EnvCheck must not log it twice.
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('does not revalidate on re-render, but validates again on remount', () => {
    const { rerender, unmount } = render(<EnvCheck />);
    expect(mockValidateEnv).toHaveBeenCalledTimes(1);

    rerender(<EnvCheck />);
    expect(mockValidateEnv).toHaveBeenCalledTimes(1);

    unmount();
    expect(mockValidateEnv).toHaveBeenCalledTimes(1);

    render(<EnvCheck />);
    expect(mockValidateEnv).toHaveBeenCalledTimes(2);
  });

  it('exposes no roles or focusable elements for interaction or keyboard navigation', () => {
    const { container } = render(<EnvCheck />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(container.querySelectorAll('*')).toHaveLength(0);
    expect(
      document.body.querySelectorAll('a, button, input, select, textarea, [tabindex]')
    ).toHaveLength(0);
    expect(document.activeElement).toBe(document.body);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    });

    expect(mockValidateEnv).toHaveBeenCalledTimes(1);
  });
});
