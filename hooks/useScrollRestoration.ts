'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const KEY_PREFIX = 'audioblocks:scroll:';

/**
 * Restores scroll position on back/forward navigation and clears it on a fresh
 * visit (issue #131). Positions live in sessionStorage so they never leak
 * across browser sessions.
 */
export function useScrollRestoration(): void {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const key = `${KEY_PREFIX}${pathname}`;
    const stored = window.sessionStorage.getItem(key);

    if (stored !== null) {
      const position = Number(stored);
      if (Number.isFinite(position)) {
        requestAnimationFrame(() => window.scrollTo(0, position));
      }
      window.sessionStorage.removeItem(key);
    }

    const save = () => {
      window.sessionStorage.setItem(key, String(window.scrollY));
    };
    window.addEventListener('pagehide', save);
    return () => {
      save();
      window.removeEventListener('pagehide', save);
    };
  }, [pathname]);
}
