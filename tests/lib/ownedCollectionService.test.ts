import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/apiClient';
import { ApiShapeError } from '@/lib/api/unwrap';
import { API_ENDPOINTS } from '@/lib/constants';
import { getOwnedCollection } from '@/lib/ownedCollectionService';
import type { OwnedCollectionItem } from '@/lib/ownedCollectionService';

vi.mock('@/lib/apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

const getMock = vi.mocked(apiClient.get);
const address = 'GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW';

const apiResponse = (body: unknown) =>
  ({ data: body }) as unknown as Awaited<ReturnType<typeof apiClient.get>>;

const item: OwnedCollectionItem = {
  songId: 7,
  songCID: 'QmTestCid',
  artistAddress: address,
  totalStreams: 12,
  totalLikes: 3,
  createdAt: 123,
  title: 'Moonlight',
};

describe('getOwnedCollection', () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it('fetches and unwraps the address collection', async () => {
    getMock.mockResolvedValue(apiResponse({ success: true, data: [item] }));

    await expect(getOwnedCollection(address)).resolves.toEqual([item]);
    expect(getMock).toHaveBeenCalledWith(API_ENDPOINTS.OWNED_COLLECTION(address));
  });

  it('returns an empty list when the owner has no collection', async () => {
    getMock.mockResolvedValue(apiResponse({ success: true, data: [] }));

    await expect(getOwnedCollection(address)).resolves.toEqual([]);
  });

  it('rejects an invalid response envelope instead of treating it as an empty collection', async () => {
    getMock.mockResolvedValue(apiResponse({ success: false, message: 'Indexer unavailable' }));

    await expect(getOwnedCollection(address)).rejects.toBeInstanceOf(ApiShapeError);
  });

  it('propagates request failures', async () => {
    getMock.mockRejectedValue(new Error('offline'));

    await expect(getOwnedCollection(address)).rejects.toThrow('offline');
  });
});
