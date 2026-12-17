export function useWakeLock(enabled) {
  $effect(() => {
    if (!enabled() || !("wakeLock" in navigator)) return;

    let sentinel = null;
    let stopped = false;

    async function acquire() {
      if (stopped || document.visibilityState !== "visible") return;
      if (sentinel && !sentinel.released) return;
      try {
        sentinel = await navigator.wakeLock.request("screen");
        if (stopped) sentinel.release();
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
