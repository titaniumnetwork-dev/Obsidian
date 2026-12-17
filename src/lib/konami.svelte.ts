import { unlockTheme } from "#lib/unlockTheme.ts";

const konamiCode = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
];

let keyPresses: string[] = [];

if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.isContentEditable ||
      ["INPUT", "TEXTAREA"].includes(target?.tagName ?? "")
    )
      return;

    keyPresses.push(e.key.toLowerCase());

    if (keyPresses.length > konamiCode.length) {
      keyPresses.shift();
    }

    const isMatch = keyPresses.join(",") === konamiCode.join(",");

    if (isMatch) {
      unlockTheme("echo", "Echo");
      keyPresses = [];
    }
  });
}
