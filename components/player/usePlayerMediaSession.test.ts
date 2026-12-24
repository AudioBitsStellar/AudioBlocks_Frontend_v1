import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { usePlayerMediaSession } from './usePlayerMediaSession';

vi.mock('@/hooks/useMediaSession', () => ({
  useMediaSession: vi.fn(),
}));

describe('usePlayerMediaSession', () => {
  let mockAudioRef: React.RefObject<HTMLAudioElement | null>;
  let mockPlayCallbacks: {
    onPlay: () => void;
    onPause: () => void;
    onPrevTrack: () => void;
    onNextTrack: () => void;
    onSeekTo: (time: number) => void;
    onSeekBackward: (offset: number) => void;
    onSeekForward: (offset: number) => void;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockAudioRef = {
      current: {
        currentTime: 30,
        play: () => Promise.resolve(),
        pause: () => {},
      } as HTMLAudioElement,
    };

    mockPlayCallbacks = {
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPrevTrack: vi.fn(),
      onNextTrack: vi.fn(),
      onSeekTo: vi.fn(),
      onSeekBackward: vi.fn(),
      onSeekForward: vi.fn(),
    };
  });

  it('calls useMediaSession with correct parameters', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: {
        title: 'Test Song',
        artist: 'Test Artist',
        cover: 'http://example.com/cover.jpg',
      },
      isPlaying: true,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    expect(useMediaSession).toHaveBeenCalledWith(expect.objectContaining({
      track: {
        title: 'Test Song',
        artist: 'Test Artist',
        cover: 'http://example.com/cover.jpg',
      },
      isPlaying: true,
      duration: 180,
    }));
  });

  it('sets isPlaying to false when buffering is true', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: {
        title: 'Test Song',
        artist: 'Test Artist',
      },
      isPlaying: true,
      isBuffering: true,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    expect(useMediaSession).toHaveBeenCalledWith(expect.objectContaining({
      isPlaying: false,
    }));
  });

  it('passes null track when currentTrack has no title', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: {
        artist: 'Test Artist',
      },
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    expect(useMediaSession).toHaveBeenCalledWith(expect.objectContaining({
      track: null,
    }));
  });

  it('provides default empty string for missing artist and cover', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: {
        title: 'Test Song',
      },
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    expect(useMediaSession).toHaveBeenCalledWith(expect.objectContaining({
      track: {
        title: 'Test Song',
        artist: '',
        cover: '',
      },
    }));
  });

  it('passes currentTime from audio element', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: {
        title: 'Test Song',
        artist: 'Test Artist',
      },
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    expect(useMediaSession).toHaveBeenCalledWith(expect.objectContaining({
      currentTime: 30,
    }));
  });

  it('defaults currentTime to 0 when audioRef.current is null', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const nullAudioRef: React.RefObject<HTMLAudioElement | null> = {
      current: null,
    };

    const params = {
      currentTrack: {
        title: 'Test Song',
      },
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: nullAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    expect(useMediaSession).toHaveBeenCalledWith(expect.objectContaining({
      currentTime: 0,
    }));
  });

  it('passes play callback', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 0,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onPlay();
    expect(mockPlayCallbacks.onPlay).toHaveBeenCalled();
  });

  it('passes pause callback', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 0,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onPause();
    expect(mockPlayCallbacks.onPause).toHaveBeenCalled();
  });

  it('handles onSeekTo callback correctly', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onSeekTo(60);

    expect(mockAudioRef.current?.currentTime).toBe(60);
  });

  it('handles onSeekTo when audioRef.current is null', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const nullAudioRef: React.RefObject<HTMLAudioElement | null> = {
      current: null,
    };

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: nullAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    expect(() => callArg.onSeekTo(60)).not.toThrow();
  });

  it('handles onSeekBackward callback with bounds checking', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onSeekBackward(10);

    expect(mockAudioRef.current?.currentTime).toBe(20);
  });

  it('clamps onSeekBackward to minimum of 0', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    mockAudioRef.current = {
      currentTime: 5,
    } as HTMLAudioElement;

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onSeekBackward(10);

    expect(mockAudioRef.current?.currentTime).toBe(0);
  });

  it('handles onSeekForward callback with bounds checking', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onSeekForward(50);

    expect(mockAudioRef.current?.currentTime).toBe(80);
  });

  it('clamps onSeekForward to maximum of duration', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    mockAudioRef.current = {
      currentTime: 170,
    } as HTMLAudioElement;

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 180,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onSeekForward(50);

    expect(mockAudioRef.current?.currentTime).toBe(180);
  });

  it('passes prev and next track callbacks', () => {
    const { useMediaSession } = require('@/hooks/useMediaSession');

    const params = {
      currentTrack: undefined,
      isPlaying: false,
      isBuffering: false,
      duration: 0,
      audioRef: mockAudioRef,
      ...mockPlayCallbacks,
    };

    renderHook(() => usePlayerMediaSession(params));

    const callArg = useMediaSession.mock.calls[0][0];
    callArg.onPrevTrack();
    expect(mockPlayCallbacks.onPrevTrack).toHaveBeenCalled();

    callArg.onNextTrack();
    expect(mockPlayCallbacks.onNextTrack).toHaveBeenCalled();
  });
});
