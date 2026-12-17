import { Sparkles } from "#lib/components/icons/index.ts";
import { storage } from "#lib/storage.svelte.ts";
import { goto } from "$app/navigation";
import { toast } from "svelte-sonner";

export function unlockTheme(id: string, name = id) {
  if (storage.hiddenThemes.includes(id)) return;

  storage.addHiddenTheme(id);
  storage.updateTheme(id);
  toast("Theme Unlocked", {
    description: `You unlocked the ${name} theme!`,
    icon: Sparkles,
    action: {
      label: "Settings",
      onClick: () => goto("/settings/appearance"),
    },
  });
}
