import { Sparkles } from "#lib/components/icons";
import { goto } from "$app/navigation";
import { toast } from "svelte-sonner";
import { storage } from "./storage.svelte";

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
      if (!storage.hiddenThemes.includes("echo")) {
        storage.addHiddenTheme("echo");
        storage.updateTheme("echo");
        toast("Theme Unlocked", {
          description: "You unlocked the Echo theme!",
          position: "bottom-center",
          icon: Sparkles,
          action: {
            label: "Settings",
            onClick: () => goto("/settings/appearance"),
          },
        });
      }
      keyPresses = [];
    }
  });
}
