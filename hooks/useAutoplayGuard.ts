'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Gracefully handles browser autoplay blocking (issue #134): detects a
 * suspended AudioContext, resumes it on the first user gesture, and reports a
 * blocked state so a "Click to play" prompt can be shown.
 */
export function useAutoplayGuard(context: AudioContext | null) {
  const [blocked, setBlocked] = useState(false);
  const [resumed, setResumed] = useState(false);

  useEffect(() => {
    if (!context) return;
    const isSuspended = context.state === 'suspended';
    setBlocked(isSuspended);
    if (!isSuspended) setResumed(true);
  }, [context]);

  const onUserGesture = useCallback(async () => {
    if (!context) return false;
    if (context.state === 'suspended') {
      await context.resume();
    }
    setBlocked(false);
    setResumed(true);
    return true;
  }, [context]);

  useEffect(() => {
    if (!blocked) return;
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    const handler = () => {
      void onUserGesture();
    };
    events.forEach((event) => window.addEventListener(event, handler, { once: true }));
    return () => events.forEach((event) => window.removeEventListener(event, handler));
  }, [blocked, onUserGesture]);

  return { blocked, resumed, onUserGesture };
}
