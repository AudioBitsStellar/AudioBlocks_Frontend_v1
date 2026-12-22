import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { EmbeddedWalletCreator } from '@/components/auth/EmbeddedWalletCreator';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUseDynamicContext = vi.fn();
const mockUseDynamicWaas = vi.fn();

vi.mock('@dynamic-labs/sdk-react-core', () => ({
  useDynamicContext: () => mockUseDynamicContext(),
  useDynamicWaas: () => mockUseDynamicWaas(),
}));

function setupWaas(overrides: Record<string, unknown> = {}) {
  const waas = {
    dynamicWaasIsEnabled: true,
    createWalletAccount: vi.fn(),
    getWaasWallets: vi.fn(() => []),
    ...overrides,
  };
  mockUseDynamicWaas.mockReturnValue(waas);
  return waas;
}

describe('EmbeddedWalletCreator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseDynamicContext.mockReturnValue({ user: { userId: 'user-1' } });
    setupWaas();
  });

  it('renders nothing when the visitor is not signed in', () => {
    mockUseDynamicContext.mockReturnValue({ user: null });

    const { container } = render(<EmbeddedWalletCreator />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when embedded wallets are disabled', () => {
    setupWaas({ dynamicWaasIsEnabled: false });

    const { container } = render(<EmbeddedWalletCreator />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the existing embedded wallet truncated instead of a create button', () => {
    setupWaas({
      getWaasWallets: vi.fn(() => [
        { address: '0x1234567890abcdef1234567890abcdef12345678' },
      ]),
    });

    render(<EmbeddedWalletCreator />);

    expect(screen.getByText('Embedded wallet:')).toBeInTheDocument();
    expect(screen.getByText('0x1234...5678')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /create embedded wallet/i })
    ).not.toBeInTheDocument();
  });

  it('shows a short existing address without truncating it', () => {
    setupWaas({
      getWaasWallets: vi.fn(() => [{ address: '0xabc123' }]),
    });

    render(<EmbeddedWalletCreator />);

    expect(screen.getByText('0xabc123')).toBeInTheDocument();
  });

  it('creates a wallet from the keyboard and shows the created address', async () => {
    const user = userEvent.setup();
    const waas = setupWaas({
      createWalletAccount: vi.fn().mockResolvedValue([
        { accountAddress: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd' },
      ]),
    });

    render(<EmbeddedWalletCreator />);

    const button = screen.getByRole('button', { name: /create embedded wallet/i });
    button.focus();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(waas.createWalletAccount).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('0xabcd...abcd')).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith('Embedded wallet created successfully.');
  });

  it('disables the button and shows progress while creation is pending', async () => {
    const user = userEvent.setup();
    let resolveCreate: (value: Array<{ accountAddress: string }>) => void = () => {};
    setupWaas({
      createWalletAccount: vi.fn(
        () =>
          new Promise<Array<{ accountAddress: string }>>((resolve) => {
            resolveCreate = resolve;
          })
      ),
    });

    render(<EmbeddedWalletCreator />);

    await user.click(screen.getByRole('button', { name: /create embedded wallet/i }));

    const pendingButton = screen.getByRole('button', { name: /creating wallet/i });
    expect(pendingButton).toBeDisabled();

    resolveCreate([{ accountAddress: '0x1111111111111111111111111111111111111111' }]);
    expect(await screen.findByText('0x1111...1111')).toBeInTheDocument();
  });

  it('reports a cancellation without treating it as a generic failure', async () => {
    const user = userEvent.setup();
    setupWaas({
      createWalletAccount: vi.fn().mockRejectedValue(new Error('User rejected the request')),
    });

    render(<EmbeddedWalletCreator />);

    await user.click(screen.getByRole('button', { name: /create embedded wallet/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Wallet creation was cancelled.');
    });
    expect(
      screen.getByRole('button', { name: /create embedded wallet/i })
    ).toBeEnabled();
  });

  it('shows the provider error message and allows retrying', async () => {
    const user = userEvent.setup();
    const createWalletAccount = vi
      .fn()
      .mockRejectedValueOnce(new Error('Wallet service unavailable'))
      .mockResolvedValueOnce([
        { accountAddress: '0x2222222222222222222222222222222222222222' },
      ]);
    setupWaas({ createWalletAccount });

    render(<EmbeddedWalletCreator />);

    await user.click(screen.getByRole('button', { name: /create embedded wallet/i }));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Wallet service unavailable');
    });

    await user.click(screen.getByRole('button', { name: /create embedded wallet/i }));
    expect(await screen.findByText('0x2222...2222')).toBeInTheDocument();
    expect(createWalletAccount).toHaveBeenCalledTimes(2);
  });

  it('falls back to a generic message for a non-Error rejection', async () => {
    const user = userEvent.setup();
    setupWaas({
      createWalletAccount: vi.fn().mockRejectedValue('boom'),
    });

    render(<EmbeddedWalletCreator />);

    await user.click(screen.getByRole('button', { name: /create embedded wallet/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Failed to create embedded wallet. Please try again.'
      );
    });
  });
});
