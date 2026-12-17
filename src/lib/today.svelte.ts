export function useToday() {
  let value = $state(new Date());

  function sync() {
    const now = new Date();
    if (now.toDateString() !== value.toDateString()) value = now;
  }

  $effect(() => {
    const midnight = new Date(value);
    midnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(sync, midnight.getTime() - Date.now());
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  });

  return {
    get current() {
      return value;
    },
  };
}
