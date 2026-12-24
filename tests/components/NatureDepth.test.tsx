import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NatureDepthSlider from '@/components/common/NatureDepth';

vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

describe('NatureDepthSlider (#996)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('renders the initial slide with an accessible region and image', () => {
    render(<NatureDepthSlider autoPlay={false} />);
    expect(screen.getByRole('region', { name: 'Featured marketplace items' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Music My Way' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Music My Way' })).toHaveAttribute('src', '/nft.svg');
    expect(screen.getByText('Northern Norway')).toBeInTheDocument();
    expect(screen.getByText('1000 Bids')).toBeInTheDocument();
  });

  it('supports tab, Enter and Space navigation and wraps in both directions', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<NatureDepthSlider autoPlay={false} />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Previous slide' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'SILWY' })).toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next slide' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('heading', { name: 'Music My Way' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('heading', { name: 'Coral Reef Paradise' })).toBeInTheDocument();
  });

  it('advances on schedule and clears timers on unmount', () => {
    const { unmount } = render(<NatureDepthSlider interval={1000} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('heading', { name: 'Coral Reef Paradise' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('heading', { name: 'Music My Way' })).toBeInTheDocument();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('honors reduced motion and optional controls and progress', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const { container } = render(<NatureDepthSlider showControls={false} showProgress={false} />);
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByRole('heading', { name: 'Music My Way' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps content and navigation available when artwork fails to load', () => {
    render(<NatureDepthSlider autoPlay={false} />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.getByRole('heading', { name: 'Music My Way' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('heading', { name: 'Coral Reef Paradise' })).toBeInTheDocument();
  });
});
