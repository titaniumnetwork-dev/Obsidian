import { BadgeCheck } from "#lib/components/icons/index.ts";
import { storage } from "#lib/storage.svelte.ts";
import { goto } from "$app/navigation";
import { toast } from "svelte-sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const pwa = $state<{ installPrompt: BeforeInstallPromptEvent | null }>({
  installPrompt: null,
});

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pwa.installPrompt = e as BeforeInstallPromptEvent;
  });

  window.addEventListener("appinstalled", () => {
    pwa.installPrompt = null;

    storage.updateSetting("libraryMode", true);
    if (window.location.pathname === "/") {
      goto("/library");
    }
    storage.setLibraryModeDismissed(true);
    toast("App Installed", {
      description: "Library mode automatically enabled.",
      icon: BadgeCheck,
      action: {
        label: "Settings",
        onClick: () => goto("/settings/general"),
      },
    });
  });
}
