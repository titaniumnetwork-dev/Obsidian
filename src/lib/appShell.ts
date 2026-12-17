import { storage } from "#lib/storage.svelte.ts";

export const toasterOptions = {
  unstyled: true,
  classes: {
    toast:
      "w-[min(22rem,calc(100vw-1.5rem))] p-3 pr-4 bg-card text-foreground text-sm flex items-start gap-3 border border-border rounded-xl shadow-lg",
    icon: "size-9 shrink-0 rounded-lg bg-secondary flex items-center justify-center [&_svg]:size-4",
    content: "flex-1 min-w-0 self-center flex flex-col gap-0.5",
    title: "font-medium leading-snug",
    description: "text-xs text-muted leading-snug",
    actionButton:
      "self-center shrink-0 h-8 px-2.5 rounded-md bg-primary text-primary-foreground font-medium cursor-pointer transition-colors hover:bg-primary/90",
  },
};

export function handlePanicKey(event: KeyboardEvent) {
  const { panicKey, panicURL } = storage.settings;
  if (panicKey && panicURL && event.code === panicKey) {
    event.preventDefault();
    window.location.assign(panicURL);
  }
}

export function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (storage.settings.closePrevention) {
    event.preventDefault();
    event.returnValue = "";
  }
}

export function watchActiveWindows() {
  if (Object.keys(storage.active).length === 0) return;

  const intervalId = setInterval(() => {
    for (const id in storage.active) {
      const { win, initialPath } = storage.active[id] ?? {};
      if (!win) continue;

      let gone = win.closed;
      if (!gone) {
        try {
          gone = win.location.pathname !== initialPath;
        } catch {}
      }
      if (gone) storage.quitActive(id);
    }
  }, 500);

  return () => clearInterval(intervalId);
}

export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {}
}
