import Cookies from 'js-cookie';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/apiClient';
import {
  fetchCommentReactions,
  getCurrentUserId,
  toggleCommentReaction,
} from '@/lib/commentReactionService';
import { API_ENDPOINTS, AUTH } from '@/lib/constants';

vi.mock('@/lib/apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('js-cookie', () => ({
  default: { get: vi.fn() },
}));

const api = vi.mocked(apiClient);
const cookies = vi.mocked(Cookies);
const response = (data: unknown) => ({ data, status: 200, headers: new Headers() });

describe('commentReactionService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches grouped reactions and falls back when the response is malformed', async () => {
    const reactions = [{ type: 'heart', count: 1, users: [{ id: 'user-1' }] }];
    api.get.mockResolvedValueOnce(response({ reactions }));
    api.get.mockResolvedValueOnce(response(null));

    await expect(fetchCommentReactions('comment-1')).resolves.toEqual(reactions);
    await expect(fetchCommentReactions(42)).resolves.toEqual([]);

    expect(api.get).toHaveBeenNthCalledWith(
      1,
      API_ENDPOINTS.COMMENT_REACTIONS('comment-1')
    );
    expect(api.get).toHaveBeenNthCalledWith(2, API_ENDPOINTS.COMMENT_REACTIONS(42));
  });

  it('propagates API errors instead of hiding a failed request', async () => {
    api.get.mockRejectedValueOnce(new Error('request failed'));

    await expect(fetchCommentReactions('comment-1')).rejects.toThrow('request failed');
  });

  it('posts the selected reaction and returns the server result', async () => {
    api.post.mockResolvedValueOnce(response({ added: true }));

    await expect(toggleCommentReaction('comment-1', 'fire')).resolves.toEqual({ added: true });

    expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.COMMENT_REACTIONS('comment-1'), {
      type: 'fire',
    });
  });

  it('reads a user id from the session token and safely ignores malformed tokens', () => {
    const payload = btoa(JSON.stringify({ id: 27 }))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
    cookies.get.mockReturnValueOnce(`header.${payload}.signature`);
    cookies.get.mockReturnValueOnce('not-a-jwt');

    expect(getCurrentUserId()).toBe('27');
    expect(getCurrentUserId()).toBeNull();
    expect(cookies.get).toHaveBeenCalledWith(AUTH.COOKIE_NAME);
  });
});
