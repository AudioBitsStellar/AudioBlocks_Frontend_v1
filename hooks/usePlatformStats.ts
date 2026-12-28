'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import apiClient from '@/lib/apiClient';

export interface PlatformStatsData {
  artists: number | null;
  songs: number | null;
  albums: number | null;
  streamers: number | null;
}

export interface UsePlatformStatsResult {
  stats: PlatformStatsData;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

type CountKey = keyof PlatformStatsData;

/** Reads `pagination.total` (or `meta.total` / `total`) from a list response. */
function readTotal(body: unknown): number | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;
  const candidates = [
    (record.pagination as Record<string, unknown> | undefined)?.total,
    (record.meta as Record<string, unknown> | undefined)?.total,
    record.total,
    (record.data as Record<string, unknown> | undefined)?.total,
    (record.data as Record<string, unknown> | undefined)?.pagination
      ? ((record.data as Record<string, unknown>).pagination as Record<string, unknown>).total
      : undefined,
  ];
  for (const value of candidates) {
    const total = Number(value);
    if (value !== undefined && value !== null && Number.isFinite(total) && total >= 0) {
      return total;
    }
  }
  return null;
}

const STAT_ENDPOINTS: Record<CountKey, string> = {
  artists: '/api/artist?page=1&limit=1',
  songs: '/api/song?page=1&limit=1',
  albums: '/api/releases?type=ep,album&page=1&limit=1',
  streamers: '/api/users?page=1&limit=1',
};

const EMPTY_STATS: PlatformStatsData = {
  artists: null,
  songs: null,
  albums: null,
  streamers: null,
};

/**
 * Loads platform totals for the Artist Hub from the backend list endpoints.
 *
 * Each endpoint is requested independently: if one route is unavailable the
 * other counts still render, and every count stays `null` (rendered as `...`)
 * rather than showing a fabricated number. If every request fails, `isError`
 * is true so the UI can offer a retry.
 */
export function usePlatformStats(): UsePlatformStatsResult {
  const [stats, setStats] = useState<PlatformStatsData>(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setIsError(false);

    const load = async () => {
      const keys = Object.keys(STAT_ENDPOINTS) as CountKey[];
      const results = await Promise.allSettled(
        keys.map((key) => apiClient.get(STAT_ENDPOINTS[key]))
      );
      if (cancelled) return;

      const next: PlatformStatsData = { ...EMPTY_STATS };
      let successCount = 0;
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          successCount += 1;
          next[keys[index]] = readTotal(result.value.data);
        }
      });

      setStats(next);
      setIsError(successCount === 0);
      setIsLoading(false);
    };

    void load().catch(() => {
      if (cancelled) return;
      setStats({ ...EMPTY_STATS });
      setIsError(true);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const refetch = useCallback(() => setReloadToken((value) => value + 1), []);

  return { stats, isLoading, isError, refetch };
}

export const PLATFORM_STAT_ENDPOINTS = STAT_ENDPOINTS;
