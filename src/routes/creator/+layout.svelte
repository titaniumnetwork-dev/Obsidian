<script>
  import { fetchClientCatalog } from "#lib/clientCatalog.js";
  import MobileBlocker from "#lib/components/MobileBlocker.svelte";
  import "#lib/consoleMessage.js";
  import "#lib/konami.svelte.js";
  import { storage } from "#lib/storage.svelte";
  import "#lib/style/layout.css";
  import { onMount } from "svelte";
  import { Toaster } from "svelte-sonner";

  let { children, data } = $props();

  onMount(async () => {
    if (!storage.isLoaded) {
      const catalogData = data.catalogData?.length
        ? data.catalogData
        : await fetchClientCatalog();
      storage.loadStorage(catalogData);
    }

    window.addEventListener("keydown", (e) => {
      if (e.code === storage.settings.panicKey) {
        if (storage.settings.panicURL) {
          e.preventDefault();
          window.location.assign(storage.settings.panicURL);
        }
      }
    });

    if (navigator.storage && navigator.storage.persist) {
      if (await navigator.storage.persisted()) {
        return;
      }

      const granted = await navigator.storage.persist();
    }
  });

  $effect(() => {
    if (Object.keys(storage.active).length === 0) return;

    const intervalId = setInterval(() => {
      for (const id in storage.active) {
        const entry = storage.active[id];
        const win = entry?.win;

        if (win) {
          try {
            if (win.closed || win.location.pathname !== entry.initialPath) {
              storage.quitActive(id);
            }
          } catch {
            if (win.closed) {
              storage.quitActive(id);
            }
          }
        }
      }
    }, 500);

    return () => clearInterval(intervalId);
  });

  function beforeUnload(e) {
    if (storage.settings.closePrevention) {
      e.preventDefault();
      e.returnValue = "";
    }
  }
</script>

<svelte:window onbeforeunload={beforeUnload} />

<Toaster
  toastOptions={{
    unstyled: true,
    classes: {
      toast:
        "w-max text-sm p-4 bg-card flex gap-4 items-center border border-border rounded-xl shadow-md",
      content: "flex-1 flex flex-col",
      description: "whitespace-nowrap text-muted",
      actionButton:
        "h-9 px-2.5 bg-primary text-primary-foreground rounded-md cursor-pointer",
    },
  }}
/>

{#if storage.isLoaded}
  <MobileBlocker>
    {@render children()}
  </MobileBlocker>
{/if}
