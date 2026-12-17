import { t } from "#lib/i18n.svelte.ts";
import { Sparkles } from "#lib/components/icons/index.ts";
import { storage } from "#lib/storage.svelte.ts";
import { goto } from "$app/navigation";
import { toast } from "svelte-sonner";

export function unlockTheme(id: string, name = id) {
  if (storage.hiddenThemes.includes(id)) return;

  storage.addHiddenTheme(id);
  storage.updateTheme(id);
  toast(t("toasts.themeUnlocked"), {
    description: t("toasts.themeUnlockedDescription", { name }),
    icon: Sparkles,
    action: {
      label: t("common.settings"),
      onClick: () => goto("/settings/appearance"),
    },
  });
}
