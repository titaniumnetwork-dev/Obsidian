export function useWakeLock(enabled: () => boolean) {
  $effect(() => {
    if (!enabled() || !("wakeLock" in navigator)) return;

    let sentinel: WakeLockSentinel | null = null;
    let stopped = false;

    async function acquire() {
      if (stopped || document.visibilityState !== "visible") return;
      if (sentinel && !sentinel.released) return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        sentinel = lock;
        if (stopped) lock.release();
      } catch {
        sentinel = null;
      }
    }

    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquire);
      sentinel?.release();
    };
  });
}
