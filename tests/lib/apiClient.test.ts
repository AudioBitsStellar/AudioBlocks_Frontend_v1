import Cookies from 'js-cookie';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import apiClient, { NetworkError, AuthError, NotFoundError, ApiError } from '../../lib/apiClient';

vi.mock('js-cookie');
vi.mock('../../lib/env', () => ({
  getValidatedEnv: () => ({ NEXT_PUBLIC_API_URL: 'http://localhost:3000' }),
}));

describe('apiClient', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('categorizes 401 as AuthError', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: new Headers(),
    } as unknown as Response);

    await expect(apiClient.get('/test')).rejects.toThrow(AuthError);
    expect(Cookies.remove).toHaveBeenCalledWith('audioblocks_jwt');
  });

  it('refreshes an expired token and retries the original request', async () => {
    vi.mocked(Cookies.get).mockImplementation((name) =>
      name === 'audioblocks_refresh_token' ? 'refresh-token' : 'expired-token'
    );
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/refresh')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({ accessToken: 'fresh-token' }),
        } as Response;
      }
      if (url === '/api/session') {
        return { ok: true, status: 200, headers: new Headers() } as Response;
      }
      const authenticatedCalls = vi
        .mocked(fetch)
        .mock.calls.filter(([request]) => String(request).endsWith('/protected')).length;
      return authenticatedCalls === 1
        ? ({ ok: false, status: 401, headers: new Headers() } as Response)
        : ({
            ok: true,
            status: 200,
            headers: new Headers(),
            json: async () => ({ success: true }),
          } as Response);
    });

    const response = await apiClient.get('/protected');

    expect(response.data).toEqual({ success: true });
    expect(Cookies.set).toHaveBeenCalledWith(
      'audioblocks_jwt',
      'fresh-token',
      expect.objectContaining({ sameSite: 'strict' })
    );
  });

  it('attaches the access token cookie as a Bearer header', async () => {
    vi.mocked(Cookies.get).mockImplementation((name) =>
      name === 'audioblocks_jwt' ? 'token-123' : undefined
    );
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ ok: true }),
    } as unknown as Response);

    await apiClient.get('/api/profile');

    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toBe('http://localhost:3000/api/profile');
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Bearer token-123');
  });

  it('does not accept refreshed cookies when the session endpoint rejects them', async () => {
    vi.mocked(Cookies.get).mockImplementation((name) =>
      name === 'audioblocks_refresh_token' ? 'refresh-token' : 'expired-token'
    );
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/refresh')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({ accessToken: 'unverified-token' }),
        } as Response;
      }
      if (url === '/api/session') {
        return { ok: false, status: 401, headers: new Headers() } as Response;
      }
      return { ok: false, status: 401, headers: new Headers() } as Response;
    });

    await expect(apiClient.get('/protected')).rejects.toThrow(AuthError);
    expect(Cookies.set).not.toHaveBeenCalledWith(
      'audioblocks_jwt',
      'unverified-token',
      expect.anything()
    );
  });

  it('categorizes 404 as NotFoundError', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 404,
      headers: new Headers(),
    } as unknown as Response);

    await expect(apiClient.get('/test')).rejects.toThrow(NotFoundError);
  });

  it('categorizes network errors as NetworkError and retries', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));

    const promise = apiClient.get('/test');
    promise.catch(() => {});
    promise.catch(() => {});

    // Fast-forward through retries
    for (let i = 0; i < 4; i++) {
      await vi.runAllTimersAsync();
    }

    await expect(promise).rejects.toThrow(NetworkError);
    expect(fetch).toHaveBeenCalledTimes(4); // 1 initial + 3 retries
  });

  it('does not retry on 4xx errors (except 401 and 429)', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Headers(),
    } as unknown as Response);

    const promise = apiClient.get('/test');

    await expect(promise).rejects.toThrow(ApiError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries on 502 errors with exponential backoff', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        headers: new Headers(),
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ recovered: true }),
      } as unknown as Response);

    const promise = apiClient.get('/test');

    await vi.runAllTimersAsync();

    const response = await promise;
    expect(response.data).toEqual({ recovered: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('retries on 503 errors with exponential backoff', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        headers: new Headers(),
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ recovered: true }),
      } as unknown as Response);

    const promise = apiClient.get('/test');

    await vi.runAllTimersAsync();

    const response = await promise;
    expect(response.data).toEqual({ recovered: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('retries on 500 errors with exponential backoff', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers(),
    } as unknown as Response);

    const promise = apiClient.get('/test');
    promise.catch(() => {});
    promise.catch(() => {});

    for (let i = 0; i < 4; i++) {
      await vi.runAllTimersAsync();
    }

    await expect(promise).rejects.toThrow(ApiError);
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('retries on 429 respecting Retry-After', async () => {
    const headers = new Headers();
    headers.set('Retry-After', '2');

    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers,
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ success: true }),
      } as unknown as Response);

    const promise = apiClient.get('/test');
    promise.catch(() => {});

    await vi.advanceTimersByTimeAsync(2000);

    const response = await promise;
    expect(response.data).toEqual({ success: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('respects abort controller', async () => {
    vi.mocked(fetch).mockImplementation(
      (url, options?: RequestInit) =>
        new Promise((resolve, reject) => {
          if (options?.signal) {
            options.signal.addEventListener('abort', () =>
              reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }))
            );
            if (options.signal.aborted) {
              reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
            }
          }
        })
    );

    const controller = new AbortController();
    const promise = apiClient.get('/test', { signal: controller.signal });
    promise.catch(() => {});

    controller.abort();

    await expect(promise).rejects.toThrow();
  });

  it('sends a unique X-Request-Id header and carries it on success', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ ok: true }),
    } as unknown as Response);

    const response = await apiClient.get('/test');

    const sentHeaders = vi.mocked(fetch).mock.calls[0][1]?.headers as Headers;
    expect(sentHeaders.get('X-Request-Id')).toBeTruthy();
    expect(response.requestId).toBe(sentHeaders.get('X-Request-Id'));
  });

  it('attaches the request id to a thrown ApiError', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Headers(),
    } as unknown as Response);

    const error = await apiClient.get('/test').catch((e) => e as ApiError);

    expect(error).toBeInstanceOf(ApiError);
    const sentHeaders = vi.mocked(fetch).mock.calls[0][1]?.headers as Headers;
    expect(error.requestId).toBe(sentHeaders.get('X-Request-Id'));
  });

  it('attaches the request id to a thrown AuthError', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Headers(),
    } as unknown as Response);

    // '/api/auth/refresh' is exempt from the auth-retry branch in request(),
    // so this exercises the plain AuthError path deterministically instead
    // of depending on refreshAccessToken()'s own (separately-tested) behavior.
    const error = await apiClient.get('/api/auth/refresh').catch((e) => e as AuthError);

    expect(error).toBeInstanceOf(AuthError);
    expect(error.requestId).toBeTruthy();
  });

  it('timeouts after 15 seconds', async () => {
    vi.mocked(fetch).mockImplementation(
      (url, options?: RequestInit) =>
        new Promise((resolve, reject) => {
          if (options?.signal) {
            options.signal.addEventListener('abort', () => {
              const err = new Error('Aborted');
              err.name = 'AbortError';
              reject(err);
            });
          }
        })
    );

    const promise = apiClient.get('/test');
    promise.catch(() => {});

    await vi.advanceTimersByTimeAsync(15000);

    await expect(promise).rejects.toThrow('Timeout');
  });
});
