import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  purchaseStorageKey,
  readPurchaseAttempt,
  reconcilePurchase,
} from '@/lib/purchaseAttempt';

const getItem = vi.fn<(key: string) => string | null>();
const fetchMock = vi.fn<typeof fetch>();

const response = (body: unknown, ok = true) =>
  ({
    ok,
    json: vi.fn().mockResolvedValue(body),
  }) as unknown as Response;

describe('purchaseStorageKey', () => {
  it('creates a scoped key from the network, buyer and token', () => {
    expect(purchaseStorageKey('testnet', 'GABC', '42')).toBe(
      'audioblocks:purchase:testnet:GABC:42'
    );
  });
});

describe('readPurchaseAttempt', () => {
  beforeEach(() => {
    getItem.mockReset();
    vi.stubGlobal('localStorage', { getItem });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns null when no recovery record exists', () => {
    getItem.mockReturnValue(null);

    expect(readPurchaseAttempt('purchase-key')).toBeNull();
    expect(getItem).toHaveBeenCalledWith('purchase-key');
  });

  it('reads a valid attempt with an optional transaction hash', () => {
    getItem.mockReturnValue(JSON.stringify({ key: 'attempt-1', txHash: 'tx-1' }));

    expect(readPurchaseAttempt('purchase-key')).toEqual({ key: 'attempt-1', txHash: 'tx-1' });
  });

  it('rejects malformed or invalid recovery data', () => {
    getItem.mockReturnValue('{');
    expect(() => readPurchaseAttempt('purchase-key')).toThrow(SyntaxError);

    getItem.mockReturnValue(JSON.stringify({ key: 'attempt-1', txHash: null }));
    expect(() => readPurchaseAttempt('purchase-key')).toThrow(
      'Purchase recovery data is invalid.'
    );
  });
});

describe('reconcilePurchase', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a confirmed status and requests the encoded attempt key', async () => {
    const attempt = { key: 'attempt/with spaces' };
    const result = { status: 'confirmed', txHash: 'tx-1' };
    fetchMock.mockResolvedValue(response(result));

    await expect(reconcilePurchase(attempt)).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent(attempt.key)),
      expect.objectContaining({ credentials: 'include', cache: 'no-store' })
    );
  });

  it('preserves pending status without a transaction hash', async () => {
    fetchMock.mockResolvedValue(response({ status: 'pending' }));

    await expect(reconcilePurchase({ key: 'attempt-1' })).resolves.toEqual({
      status: 'pending',
    });
  });

  it('rejects unavailable or unconfirmed status responses', async () => {
    fetchMock.mockResolvedValue(response({}, false));
    await expect(reconcilePurchase({ key: 'attempt-1' })).rejects.toThrow(
      'Purchase status unavailable.'
    );

    fetchMock.mockResolvedValue(response({ status: 'confirmed' }));
    await expect(reconcilePurchase({ key: 'attempt-1' })).rejects.toThrow(
      'Purchase status is not confirmed yet.'
    );
  });

  it('propagates network errors', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(reconcilePurchase({ key: 'attempt-1' })).rejects.toThrow('offline');
  });
});
