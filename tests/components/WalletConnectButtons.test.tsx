import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WalletConnectButtons } from '@/components/auth/WalletConnectButtons';

const { mockSetShowAuthFlow, mockToastError, mockContext } = vi.hoisted(() => ({
  mockSetShowAuthFlow: vi.fn(),
  mockToastError: vi.fn(),
  mockContext: { user: null as { userId: string } | null },
}));

vi.mock('@dynamic-labs/sdk-react-core', () => ({
  useDynamicContext: () => ({
    user: mockContext.user,
    setShowAuthFlow: mockSetShowAuthFlow,
  }),
}));

vi.mock('sonner', () => ({ toast: { error: mockToastError } }));

/** Mirror of the injected-extension guard in the component. */
function setInjectedWallet(present: boolean) {
  if (present) {
    (window as unknown as { ethereum?: unknown }).ethereum = {};
  } else {
    delete (window as unknown as { ethereum?: unknown }).ethereum;
  }
}

describe('WalletConnectButtons (#990)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockContext.user = null;
    setInjectedWallet(true);
  });

  afterEach(() => {
    setInjectedWallet(false);
  });

  it('offers both wallet entry points to a signed-out visitor', () => {
    render(<WalletConnectButtons />);

    expect(screen.getByRole('button', { name: 'Connect with MetaMask' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect with WalletConnect' })).toBeInTheDocument();
  });

  it('renders nothing once the visitor is authenticated', () => {
    mockContext.user = { userId: 'user-1' };
    const { container } = render(<WalletConnectButtons />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('opens the Dynamic auth flow from MetaMask when an extension is injected', async () => {
    const user = userEvent.setup();
    const onLoginStart = vi.fn();

    render(<WalletConnectButtons onLoginStart={onLoginStart} />);
    await user.click(screen.getByRole('button', { name: 'Connect with MetaMask' }));

    expect(onLoginStart).toHaveBeenCalledTimes(1);
    expect(mockSetShowAuthFlow).toHaveBeenCalledWith(true);
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it('surfaces an install hint instead of the auth flow when no wallet exists', async () => {
    const user = userEvent.setup();
    setInjectedWallet(false);

    render(<WalletConnectButtons />);
    await user.click(screen.getByRole('button', { name: 'Connect with MetaMask' }));

    expect(mockSetShowAuthFlow).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledTimes(1);
    const [message, options] = mockToastError.mock.calls[0] as [
      string,
      { action: { label: string; onClick: () => void }; duration: number },
    ];
    expect(message).toMatch(/No wallet extension detected/i);
    expect(options.duration).toBeGreaterThan(0);
    expect(options.action.label).toBe('Wallet guide');
  });

  it('still opens WalletConnect when no injected wallet is present', async () => {
    const user = userEvent.setup();
    setInjectedWallet(false);

    render(<WalletConnectButtons />);
    await user.click(screen.getByRole('button', { name: 'Connect with WalletConnect' }));

    expect(mockSetShowAuthFlow).toHaveBeenCalledWith(true);
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it('is operable from the keyboard alone', async () => {
    const user = userEvent.setup();
    const onLoginStart = vi.fn();

    render(<WalletConnectButtons onLoginStart={onLoginStart} />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Connect with MetaMask' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(mockSetShowAuthFlow).toHaveBeenCalledWith(true);
    expect(onLoginStart).toHaveBeenCalledTimes(1);
  });

  it('honours a custom className on the wrapper', () => {
    const { container } = render(<WalletConnectButtons className="mt-4" />);

    expect(container.firstElementChild).toHaveClass('mt-4');
  });
});
