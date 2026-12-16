import { unlockTheme } from "#lib/unlockTheme.js";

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

let keyPresses = [];

if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => {
    if (
      e.target.isContentEditable ||
      ["INPUT", "TEXTAREA"].includes(e.target.tagName)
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
