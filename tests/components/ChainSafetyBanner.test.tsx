import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ChainSafetyBanner from '@/components/ChainSafetyBanner';
import { checkChainSafety, type ChainPolicy } from '@/lib/chainSafety';

vi.mock('@/lib/chainSafety', () => ({ checkChainSafety: vi.fn() }));

const mockCheckChainSafety = vi.mocked(checkChainSafety);

const CHECKING_MESSAGE =
  'Checking chain configuration. Transactions are unavailable until verified.';
const BLOCKED_MESSAGE =
  'Transactions blocked: chain configuration could not be verified. Contact support.';
const NON_MAINNET_MESSAGE = 'Non-mainnet environment — assets have no mainnet value.';

const policy: ChainPolicy = {
  networkPassphrase: 'Test SDF Network ; September 2015',
  chainId: 'chain-id',
  rpcUrl: 'https://rpc.example.invalid',
  contracts: [],
  assets: [],
};

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('NEXT_PUBLIC_STELLAR_NETWORK', 'public');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('ChainSafetyBanner', () => {
  it('shows the checking notice while verification is pending', () => {
    const pending = deferred<ChainPolicy>();
    mockCheckChainSafety.mockReturnValue(pending.promise);

    render(<ChainSafetyBanner />);

    expect(mockCheckChainSafety).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent(CHECKING_MESSAGE);
  });

  it('renders nothing on mainnet once the chain configuration is verified', async () => {
    mockCheckChainSafety.mockResolvedValue(policy);

    render(<ChainSafetyBanner />);

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(mockCheckChainSafety).toHaveBeenCalledTimes(1);
  });

  it('blocks transactions when verification fails', async () => {
    mockCheckChainSafety.mockRejectedValue(new Error('rpc unreachable'));

    render(<ChainSafetyBanner />);

    const banner = await screen.findByRole('alert');
    await waitFor(() => {
      expect(banner).toHaveTextContent(BLOCKED_MESSAGE);
    });
    expect(banner).not.toHaveTextContent(CHECKING_MESSAGE);
  });

  it('warns about non-mainnet value and clears the checking notice after verification', async () => {
    vi.stubEnv('NEXT_PUBLIC_STELLAR_NETWORK', 'testnet');
    const pending = deferred<ChainPolicy>();
    mockCheckChainSafety.mockReturnValue(pending.promise);

    render(<ChainSafetyBanner />);

    expect(screen.getByRole('alert')).toHaveTextContent(NON_MAINNET_MESSAGE);
    expect(screen.getByRole('alert')).toHaveTextContent(CHECKING_MESSAGE);

    await act(async () => {
      pending.resolve(policy);
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).not.toHaveTextContent(CHECKING_MESSAGE);
    });
    expect(screen.getByRole('alert')).toHaveTextContent(NON_MAINNET_MESSAGE);
  });

  it('shows both the non-mainnet warning and the blocked error when verification fails', async () => {
    vi.stubEnv('NEXT_PUBLIC_STELLAR_NETWORK', 'futurenet');
    mockCheckChainSafety.mockRejectedValue(new Error('bad config'));

    render(<ChainSafetyBanner />);

    await waitFor(() => {
      const banner = screen.getByRole('alert');
      expect(banner).toHaveTextContent(NON_MAINNET_MESSAGE);
      expect(banner).toHaveTextContent(BLOCKED_MESSAGE);
    });
  });

  it('recovers on remount instead of caching a previous failure', async () => {
    mockCheckChainSafety.mockRejectedValueOnce(new Error('transient outage'));
    const first = render(<ChainSafetyBanner />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(BLOCKED_MESSAGE);
    });
    first.unmount();

    mockCheckChainSafety.mockResolvedValueOnce(policy);
    render(<ChainSafetyBanner />);

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(mockCheckChainSafety).toHaveBeenCalledTimes(2);
  });

  it('exposes a non-interactive alert that does not capture keyboard focus', async () => {
    const user = userEvent.setup();
    const pending = deferred<ChainPolicy>();
    mockCheckChainSafety.mockReturnValue(pending.promise);

    render(<ChainSafetyBanner />);

    const banner = screen.getByRole('alert');
    expect(banner).toBeVisible();
    expect(banner.querySelectorAll('a, button, input, select, textarea, [tabindex]')).toHaveLength(
      0
    );

    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it('ignores a verification result that settles after unmount', async () => {
    const pending = deferred<ChainPolicy>();
    mockCheckChainSafety.mockReturnValue(pending.promise);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { unmount } = render(<ChainSafetyBanner />);
    unmount();

    await act(async () => {
      pending.reject(new Error('late failure'));
    });

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
