import { Sparkles } from "#lib/components/icons";
import { storage } from "#lib/storage.svelte.js";
import { goto } from "$app/navigation";
import { toast } from "svelte-sonner";

export function unlockTheme(id, name = id) {
  if (storage.hiddenThemes.includes(id)) return;

  storage.addHiddenTheme(id);
  storage.updateTheme(id);
  toast("Theme Unlocked", {
    description: `You unlocked the ${name} theme!`,
    position: "bottom-center",
    icon: Sparkles,
    action: {
      label: "Settings",
      onClick: () => goto("/settings/appearance"),
    },
  });
}
