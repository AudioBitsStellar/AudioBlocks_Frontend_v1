import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BuyButton from '@/components/common/BuyButton';

const mockUseStellarWallet = vi.fn();
const mockUseStellarBalance = vi.fn();
const mockUseSorobanRelay = vi.fn();
const mockIsFeatureEnabled = vi.fn();
const mockTrackEvent = vi.fn();
const mockExtractFeeFromPrepareResponse = vi.fn();

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: toastMocks,
}));

vi.mock('@/context/StellarWalletContext', () => ({
  useStellarWallet: () => mockUseStellarWallet(),
}));

vi.mock('@/hooks/useStellarBalance', () => ({
  useStellarBalance: () => mockUseStellarBalance(),
}));

vi.mock('@/hooks/useSorobanRelay', () => ({
  useSorobanRelay: (options: unknown) => mockUseSorobanRelay(options),
}));

vi.mock('@/lib/featureFlags', () => ({
  isFeatureEnabled: (flag: string) => mockIsFeatureEnabled(flag),
}));

vi.mock('@/lib/analytics', () => ({
  trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
}));

vi.mock('@/lib/sorobanFee', () => ({
  extractFeeFromPrepareResponse: (data: unknown) => mockExtractFeeFromPrepareResponse(data),
}));

vi.mock('@/lib/apiUrl', () => ({
  getApiUrl: (path: string) => `http://localhost:3000/api/${path}`,
}));

vi.mock('@/components/ExplorerLink', () => ({
  ExplorerLink: ({ children, value }: { children: React.ReactNode; value: string }) => (
    <a href={`https://stellar.expert/explorer/testnet/tx/${value}`}>{children}</a>
  ),
}));

vi.mock('@/components/help/WalletHelpLink', () => ({
  default: () => <a href="/help/wallet">Need help with your wallet?</a>,
}));

vi.mock('@/components/NetworkFeeDisplay', () => ({
  NetworkFeeDisplay: ({ feeXLM }: { feeXLM: number }) => <span>Network fee: {feeXLM} XLM</span>,
}));

interface RelayOptionsCapture {
  purchaseTokenId: string;
  prepare: (idempotencyKey?: string) => Promise<unknown>;
  submit: (signedXdr: string, idempotencyKey?: string) => Promise<unknown>;
  onSuccess?: (result: { txHash?: string }) => void;
  onError?: (err: Error) => void;
}

const defaultProps = {
  tokenId: 'token-123',
  price: '10 XLM',
  label: 'Buy now',
  artistName: 'Ada Lovelace',
  songTitle: 'Analytical Engine',
};

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function renderBuyButton(
  props: Partial<typeof defaultProps> = {},
  queryClient = createTestQueryClient()
) {
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <BuyButton {...defaultProps} {...props} />
      </QueryClientProvider>
    ),
  };
}

describe('BuyButton', () => {
  let mockRun: ReturnType<typeof vi.fn>;
  let mockReset: ReturnType<typeof vi.fn>;
  let capturedRelayOptions: RelayOptionsCapture;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRun = vi.fn().mockResolvedValue(undefined);
    mockReset = vi.fn();

    mockIsFeatureEnabled.mockReturnValue(true);
    mockUseStellarWallet.mockReturnValue({
      publicKey: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
    });
    mockUseStellarBalance.mockReturnValue({
      data: { xlm: 50, spendableXlm: 45, isFunded: true },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockUseSorobanRelay.mockImplementation((options: RelayOptionsCapture) => {
      capturedRelayOptions = options;
      return {
        run: mockRun,
        status: 'idle',
        txHash: null,
        error: null,
        reset: mockReset,
      };
    });
    mockExtractFeeFromPrepareResponse.mockReturnValue({ xlm: 0.01 });
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('states and rendering', () => {
    it('renders a disabled "Coming soon" button when marketplaceTrading is disabled', () => {
      mockIsFeatureEnabled.mockReturnValue(false);

      renderBuyButton();

      const button = screen.getByRole('button', { name: 'Coming soon' });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('title', 'Buying is not available yet');
    });

    it('renders the provided label and disables the trigger when wallet is disconnected', () => {
      mockUseStellarWallet.mockReturnValue({ publicKey: null });

      renderBuyButton();

      const button = screen.getByRole('button', { name: 'Buy now' });
      expect(button).toBeDisabled();
    });

    it('renders the enabled trigger button when wallet is connected', () => {
      renderBuyButton();

      const button = screen.getByRole('button', { name: 'Buy now' });
      expect(button).toBeEnabled();
    });

    it.each([
      ['preparing', 'Preparing...'],
      ['awaiting-signature', 'Awaiting signature...'],
      ['submitting', 'Submitting...'],
      ['pending', 'Purchase pending...'],
    ] as const)('shows "%s" loading state as "%s" and disables trigger', (status, expectedText) => {
      mockUseSorobanRelay.mockImplementation((options: RelayOptionsCapture) => {
        capturedRelayOptions = options;
        return {
          run: mockRun,
          status,
          txHash: status === 'pending' ? 'tx-abc-123' : null,
          error: null,
          reset: mockReset,
        };
      });

      renderBuyButton();

      const button = screen.getByRole('button', { name: expectedText });
      expect(button).toBeDisabled();

      if (status === 'pending') {
        const statusBanner = screen.getByRole('status');
        expect(statusBanner).toHaveTextContent(
          'Checking purchase status with the server. Do not buy again.'
        );
        expect(screen.getByRole('link', { name: /view transaction/i })).toHaveAttribute(
          'href',
          'https://stellar.expert/explorer/testnet/tx/tx-abc-123'
        );
      }
    });

    it('renders "Owned" and disables trigger when status is success', () => {
      mockUseSorobanRelay.mockImplementation((options: RelayOptionsCapture) => {
        capturedRelayOptions = options;
        return {
          run: mockRun,
          status: 'success',
          txHash: 'tx-done',
          error: null,
          reset: mockReset,
        };
      });

      renderBuyButton();

      const button = screen.getByRole('button', { name: 'Owned' });
      expect(button).toBeDisabled();
    });

    it('omits optional songTitle and artistName in modal when not provided', async () => {
      const user = userEvent.setup();
      renderBuyButton({ songTitle: undefined, artistName: undefined });

      await user.click(screen.getByRole('button', { name: 'Buy now' }));

      const dialog = screen.getByRole('dialog', { name: 'Confirm purchase' });
      expect(dialog).toBeInTheDocument();
      expect(dialog).not.toHaveTextContent('Song:');
      expect(dialog).not.toHaveTextContent('Artist:');
      expect(dialog).toHaveTextContent('Price: 10 XLM');
    });

    it('disables confirm button when balance is loading, errored, unfunded, or insufficient', async () => {
      const user = userEvent.setup();

      mockUseStellarBalance.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
        refetch: vi.fn(),
      });
      const { rerender } = renderBuyButton();
      await user.click(screen.getByRole('button', { name: 'Buy now' }));
      expect(screen.getByRole('button', { name: 'Confirm purchase' })).toBeDisabled();

      mockUseStellarBalance.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        refetch: vi.fn(),
      });
      rerender(
        <QueryClientProvider client={createTestQueryClient()}>
          <BuyButton {...defaultProps} />
        </QueryClientProvider>
      );
      expect(screen.getByRole('button', { name: 'Confirm purchase' })).toBeDisabled();

      mockUseStellarBalance.mockReturnValue({
        data: { xlm: 0, spendableXlm: 0, isFunded: false },
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
      });
      rerender(
        <QueryClientProvider client={createTestQueryClient()}>
          <BuyButton {...defaultProps} />
        </QueryClientProvider>
      );
      expect(screen.getByRole('button', { name: 'Confirm purchase' })).toBeDisabled();

      mockUseStellarBalance.mockReturnValue({
        data: { xlm: 10, spendableXlm: 9.5, isFunded: true },
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
      });
      rerender(
        <QueryClientProvider client={createTestQueryClient()}>
          <BuyButton {...defaultProps} />
        </QueryClientProvider>
      );
      expect(screen.getByRole('button', { name: 'Confirm purchase' })).toBeDisabled();
    });

    it('handles non-numeric price strings safely without blocking funded accounts', async () => {
      const user = userEvent.setup();
      mockUseStellarBalance.mockReturnValue({
        data: { xlm: 1, spendableXlm: 0.5, isFunded: true },
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
      });

      renderBuyButton({ price: 'Free' });
      await user.click(screen.getByRole('button', { name: 'Buy now' }));

      expect(screen.getByRole('button', { name: 'Confirm purchase' })).toBeEnabled();
    });

    it('displays an alert banner in the modal when relay reports an error', async () => {
      const user = userEvent.setup();
      mockUseSorobanRelay.mockImplementation((options: RelayOptionsCapture) => {
        capturedRelayOptions = options;
        return {
          run: mockRun,
          status: 'error',
          txHash: null,
          error: 'Transaction simulation failed',
          reset: mockReset,
        };
      });

      renderBuyButton();
      await user.click(screen.getByRole('button', { name: 'Buy now' }));

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Transaction simulation failed');
    });
  });

  describe('user interactions and keyboard accessibility', () => {
    it('opens the confirmation modal and runs purchase on Confirm purchase click', async () => {
      const user = userEvent.setup();
      renderBuyButton();

      await user.click(screen.getByRole('button', { name: 'Buy now' }));

      const dialog = screen.getByRole('dialog', { name: 'Confirm purchase' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveTextContent('Analytical Engine');
      expect(dialog).toHaveTextContent('Ada Lovelace');
      expect(dialog).toHaveTextContent('10 XLM');

      await user.click(screen.getByRole('button', { name: 'Confirm purchase' }));
      expect(mockRun).toHaveBeenCalledTimes(1);
    });

    it('closes the modal and resets relay state on Cancel click', async () => {
      const user = userEvent.setup();
      renderBuyButton();

      await user.click(screen.getByRole('button', { name: 'Buy now' }));
      expect(screen.getByRole('dialog', { name: 'Confirm purchase' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Confirm purchase' })).not.toBeInTheDocument();
      });
      expect(mockReset).toHaveBeenCalledTimes(1);
    });

    it('supports keyboard activation with Enter and closes modal on Escape', async () => {
      const user = userEvent.setup();
      renderBuyButton();

      const trigger = screen.getByRole('button', { name: 'Buy now' });
      trigger.focus();
      expect(trigger).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(screen.getByRole('dialog', { name: 'Confirm purchase' })).toBeInTheDocument();

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Confirm purchase' })).not.toBeInTheDocument();
      });
      expect(mockReset).toHaveBeenCalledTimes(1);
    });
  });

  describe('relay callbacks and async failure paths', () => {
    it('prepare posts to prepare-buy, extracts fee, and displays network fee', async () => {
      const user = userEvent.setup();
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({
          xdr: 'AAAA',
          networkPassphrase: 'Test SDF Network ; September 2015',
          fee: '100000',
        }),
      });
      global.fetch = fetchMock;
      mockExtractFeeFromPrepareResponse.mockReturnValue({ xlm: 0.025 });

      renderBuyButton();
      await user.click(screen.getByRole('button', { name: 'Buy now' }));

      let result: unknown;
      await act(async () => {
        result = await capturedRelayOptions.prepare('idem-1');
      });

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:3000/api/marketplace/prepare-buy',
        expect.objectContaining({
          method: 'POST',
          credentials: 'include',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Idempotency-Key': 'idem-1',
          }),
        })
      );
      expect(result).toEqual(expect.objectContaining({ xdr: 'AAAA' }));
      expect(screen.getByText('Network fee: 0.025 XLM')).toBeInTheDocument();
    });

    it('prepare throws mapped error or fallback message on non-OK response and rejects on network error', async () => {
      renderBuyButton();

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        json: vi.fn().mockResolvedValue({ code: 'INSUFFICIENT_BALANCE' }),
      });
      await expect(capturedRelayOptions.prepare()).rejects.toThrow(/insufficient/i);

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        json: vi.fn().mockResolvedValue({}),
      });
      await expect(capturedRelayOptions.prepare()).rejects.toThrow('Failed to prepare transaction');

      global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network down'));
      await expect(capturedRelayOptions.prepare()).rejects.toThrow('Network down');
    });

    it('submit posts signedXdr and throws on non-OK response', async () => {
      renderBuyButton();

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ txHash: 'hash-123' }),
      });
      await expect(capturedRelayOptions.submit('signed-xdr', 'idem-2')).resolves.toEqual({
        txHash: 'hash-123',
      });

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        json: vi.fn().mockResolvedValue({}),
      });
      await expect(capturedRelayOptions.submit('signed-xdr')).rejects.toThrow(
        'Failed to submit transaction'
      );
    });

    it('onSuccess shows toast, tracks purchase, invalidates queries, and closes modal', async () => {
      const user = userEvent.setup();
      const queryClient = createTestQueryClient();
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderBuyButton({}, queryClient);
      await user.click(screen.getByRole('button', { name: 'Buy now' }));
      expect(screen.getByRole('dialog', { name: 'Confirm purchase' })).toBeInTheDocument();

      act(() => {
        capturedRelayOptions.onSuccess?.({ txHash: 'tx-999' });
      });

      expect(toastMocks.success).toHaveBeenCalledTimes(1);
      expect(mockTrackEvent).toHaveBeenCalledWith('purchase', {
        tokenId: 'token-123',
        price: '10 XLM',
        network: process.env.NEXT_PUBLIC_STELLAR_NETWORK,
      });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['marketplace'] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['nft'] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['collection'] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['owned-collection'] });
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Confirm purchase' })).not.toBeInTheDocument();
      });
    });

    it('onError shows error toast using mapped error or message', () => {
      renderBuyButton();

      act(() => {
        capturedRelayOptions.onError?.(new Error('Relay failed'));
      });

      expect(toastMocks.error).toHaveBeenCalledWith('Relay failed');
    });
  });
});
