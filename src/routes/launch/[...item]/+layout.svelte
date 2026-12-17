<script>
  import {
    handleBeforeUnload,
    handlePanicKey,
    requestPersistentStorage,
    toasterOptions,
    watchActiveWindows,
  } from "#lib/appShell.js";
  import { fetchClientCatalog } from "#lib/clientCatalog.js";
  import "#lib/consoleMessage.js";
  import "#lib/konami.svelte.js";
  import { storage } from "#lib/storage.svelte";
  import "#lib/style/layout.css";
  import { useWakeLock } from "#lib/wakeLock.svelte.js";
  import { onMount } from "svelte";
  import { Toaster } from "svelte-sonner";

  let { children, data } = $props();

  onMount(async () => {
    const catalogData = data.catalogData?.length
      ? data.catalogData
      : await fetchClientCatalog();
    storage.loadStorage(catalogData);
    requestPersistentStorage();
  });

  $effect(watchActiveWindows);

  useWakeLock(() => storage.settings.keepAwake);
</script>

<svelte:window onbeforeunload={handleBeforeUnload} onkeydown={handlePanicKey} />

<Toaster position="bottom-right" toastOptions={toasterOptions} />

{#if storage.isLoaded}
  {@render children()}
{/if}
