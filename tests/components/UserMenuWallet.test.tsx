import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserMenuWallet } from '@/components/common/dashboard/topnavbar/UserMenuWallet';

vi.mock('@/components/AddressDisplay', () => ({
  default: ({ address }: { address: string }) => <span>{address}</span>,
}));

describe('UserMenuWallet (#1011)', () => {
  const onConnect = vi.fn();
  const onDisconnect = vi.fn();
  const renderWallet = (publicKey: string | null, isConnecting = false) =>
    render(
      <UserMenuWallet
        isConnecting={isConnecting}
        publicKey={publicKey}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />
    );

  beforeEach(() => vi.clearAllMocks());

  it('connects from the keyboard when there is no wallet', async () => {
    const user = userEvent.setup();
    renderWallet(null);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Connect Stellar Wallet' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onConnect).toHaveBeenCalledTimes(1);
  });

  it('blocks repeat clicks while connecting', async () => {
    renderWallet(null, true);
    const button = screen.getByRole('button', { name: 'Connecting...' });
    expect(button).toBeDisabled();
    await userEvent.setup().click(button);
    expect(onConnect).not.toHaveBeenCalled();
  });

  it('shows the address and disconnects a connected wallet', async () => {
    renderWallet('GABC');
    expect(screen.getByText('GABC')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /connect stellar/i })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Disconnect Wallet' }));
    expect(onDisconnect).toHaveBeenCalledTimes(1);
  });

  it('treats an empty key as disconnected', () => {
    renderWallet('');
    expect(screen.getByRole('button', { name: 'Connect Stellar Wallet' })).toBeEnabled();
  });
});
