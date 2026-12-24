import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UserMenuGuest } from '@/components/common/dashboard/topnavbar/UserMenuGuest';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    onClick,
    ...props
  }: ComponentProps<'a'>) => (
    <a href={href} onClick={onClick} {...props}>
      {children}
    </a>
  ),
}));

describe('UserMenuGuest', () => {
  it('welcomes guests and lets them open wallet connection by keyboard', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<UserMenuGuest onClose={onClose} />);

    expect(screen.getByText('Welcome')).toBeInTheDocument();
    expect(screen.getByText('Connect your wallet to access your dashboard')).toBeInTheDocument();
    const connect = screen.getByRole('link', { name: 'Connect Wallet' });
    expect(connect).toHaveAttribute('href', '/');

    connect.focus();
    await user.keyboard('{Enter}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
