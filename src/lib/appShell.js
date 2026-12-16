import { storage } from "#lib/storage.svelte.js";

export const toasterOptions = {
  unstyled: true,
  classes: {
    toast:
      "w-max max-w-[calc(100vw-2rem)] text-sm p-4 bg-card flex gap-4 items-center border border-border rounded-xl shadow-md",
    content: "flex-1 flex flex-col min-w-0",
    description: "sm:whitespace-nowrap text-muted",
    actionButton:
      "h-9 px-2.5 bg-primary text-primary-foreground rounded-md cursor-pointer",
  },
};

export function handlePanicKey(event) {
  const { panicKey, panicURL } = storage.settings;
  if (panicKey && panicURL && event.code === panicKey) {
    event.preventDefault();
    window.location.assign(panicURL);
  }
}

export function handleBeforeUnload(event) {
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
