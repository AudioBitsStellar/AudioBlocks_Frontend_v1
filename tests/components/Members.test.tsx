import { cloneElement, type ReactElement, type ReactNode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Members from '@/components/common/collective/Members';

const slider = vi.hoisted(() => ({ next: vi.fn(), previous: vi.fn(), fail: false }));
vi.mock('next/image', () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }));
vi.mock('react-slick', () => ({ default: ({ children, nextArrow, prevArrow }: { children: ReactNode; nextArrow: ReactElement<{ onClick: () => void }>; prevArrow: ReactElement<{ onClick: () => void }> }) => {
  if (slider.fail) throw new Error('Carousel unavailable');
  return <div>{children}{cloneElement(prevArrow, { onClick: slider.previous })}{cloneElement(nextArrow, { onClick: slider.next })}</div>;
} }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
beforeEach(() => { vi.clearAllMocks(); slider.fail = false; });

describe('Members', () => {
  it('renders all four members with accessible artwork', () => {
    render(<Members />);
    expect(screen.getByRole('heading', { name: /Meet The Collective/i })).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Misty Brown' })).toHaveLength(4);
    expect(screen.getAllByText('Artist')).toHaveLength(4);
  });

  it('supports click, Enter and Space on carousel navigation', async () => {
    const user = userEvent.setup();
    render(<Members />);
    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(slider.previous).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next slide' })).toHaveFocus();
    await user.keyboard('{Enter} ');
    expect(slider.next).toHaveBeenCalledTimes(2);
    await user.keyboard('x');
    expect(slider.next).toHaveBeenCalledTimes(2);
  });

  it('propagates carousel failures to the parent error boundary', () => {
    slider.fail = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Members />)).toThrow('Carousel unavailable');
  });
});
