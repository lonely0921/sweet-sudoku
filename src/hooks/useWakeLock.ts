import { useEffect } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface NavigatorWakeLockLike {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export function isWakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as unknown as NavigatorWakeLockLike;
  return typeof nav.wakeLock?.request === 'function';
}

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !isWakeLockSupported()) return;

    const nav = navigator as unknown as NavigatorWakeLockLike;
    let sentinel: WakeLockSentinelLike | null = null;
    let disposed = false;

    const requestLock = async (): Promise<void> => {
      if (disposed || document.hidden || !nav.wakeLock) return;
      try {
        const next = await nav.wakeLock.request('screen');
        if (disposed) {
          void next.release().catch(() => {});
          return;
        }
        sentinel = next;
      } catch {
        // Ignore Wake Lock permission or low-battery denials gracefully
      }
    };

    const handleVisibility = (): void => {
      if (!document.hidden && (!sentinel || sentinel.released)) {
        void requestLock();
      }
    };

    void requestLock();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {});
      }
      sentinel = null;
    };
  }, [active]);
}
