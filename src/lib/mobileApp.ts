export function isMobileApp() {
  if (typeof window === "undefined") return false;
  return (
    ("standalone" in navigator && navigator.standalone === true) ||
    window.matchMedia("(display-mode: standalone) and (pointer: coarse)")
      .matches
  );
}
