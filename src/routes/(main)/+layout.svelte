<script>
  import {
    fetchClientCatalog,
    fetchClientCollections,
    fetchClientPorters,
  } from "#lib/clientCatalog.js";
  import Footer from "#lib/components/Footer.svelte";
  import MobileBottomBar from "#lib/components/MobileBottomBar.svelte";
  import Sidebar from "#lib/components/Sidebar.svelte";
  import VersionSelectModal from "#lib/components/VersionSelectModal.svelte";
  import "#lib/consoleMessage.js";
  import { discordPresence } from "#lib/discordPresence.svelte.js";
  import "#lib/konami.svelte.js";
  import { storage } from "#lib/storage.svelte";
  import "#lib/style/layout.css";
  import { afterNavigate, beforeNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import { onMount, untrack } from "svelte";
  import { Toaster } from "svelte-sonner";

  let { children, data } = $props();

  $effect.pre(() => {
    const collectionsData = data.collectionsData;
    if (collectionsData && Object.keys(collectionsData).length > 0) {
      untrack(() => {
        if (storage.collections !== collectionsData) {
          storage.collections = collectionsData;
        }
      });
    }
  });

  let scrollContainer = $state(null);
  let versionModalGame = $state(null);
  const scrollPositions = new Map();

  beforeNavigate(({ from, to }) => {
    if (scrollContainer && from?.url) {
      if (!to?.url || from.url.pathname !== to.url.pathname) {
        scrollPositions.set(
          from.url.pathname + from.url.search,
          scrollContainer.scrollTop,
        );
      }
    }
  });

  afterNavigate(({ from, to, type }) => {
    if (!scrollContainer || !to?.url) return;

    if (from?.url && from.url.pathname === to.url.pathname) {
      scrollContainer.scrollTop = 0;
      requestAnimationFrame(() => {
        if (scrollContainer) scrollContainer.scrollTop = 0;
      });
      return;
    }

    const key = to.url.pathname + to.url.search;
    const saved = scrollPositions.get(key);
    if (saved != null && type !== "enter") {
      requestAnimationFrame(() => {
        if (scrollContainer) {
          scrollContainer.scrollTop = saved;
          requestAnimationFrame(() => {
            if (scrollContainer && scrollContainer.scrollTop !== saved) {
              scrollContainer.scrollTop = saved;
            }
          });
        }
      });
    } else {
      scrollContainer.scrollTop = 0;
    }
  });

  onMount(() => {
    let active = true;

    const checkSwUpdate = () => {
      if (!navigator.onLine) return;
      navigator.serviceWorker
        ?.getRegistration()
        .then((reg) => reg?.update().catch(() => {}));
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkSwUpdate();
      }
    };

    checkSwUpdate();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    storage.registerVersionPicker((game) => {
      versionModalGame = game;
    });

    const handlePanicKey = (e) => {
      if (e.code === storage.settings.panicKey) {
        if (storage.settings.panicURL) {
          e.preventDefault();
          window.location.assign(storage.settings.panicURL);
        }
      }
    };

    (async () => {
      const [catalogData, collectionsData, portersData] = await Promise.all([
        data.catalogData?.length ? data.catalogData : fetchClientCatalog(),
        data.collectionsData && Object.keys(data.collectionsData).length > 0
          ? data.collectionsData
          : fetchClientCollections(),
        data.portersData && Object.keys(data.portersData).length > 0
          ? data.portersData
          : fetchClientPorters(),
      ]);

      if (!active) return;

      await storage.loadStorage(catalogData, collectionsData, portersData);
      if (navigator.onLine) {
        discordPresence.refreshStatus();
      }
      window.addEventListener("keydown", handlePanicKey);

      if (
        navigator.storage?.persist &&
        !(await navigator.storage.persisted())
      ) {
        await navigator.storage.persist();
      }
    })().catch((err) => {
      console.error("Failed to initialize app storage:", err);
    });

    return () => {
      active = false;
      storage.registerVersionPicker(null);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("keydown", handlePanicKey);
    };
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
        "w-max max-w-[calc(100vw-2rem)] text-sm p-4 bg-card flex gap-4 items-center border border-border rounded-xl shadow-md",
      content: "flex-1 flex flex-col min-w-0",
      description: "sm:whitespace-nowrap text-muted",
      actionButton:
        "h-9 px-2.5 bg-primary text-primary-foreground rounded-md cursor-pointer",
    },
  }}
/>

{#if storage.isLoaded}
  <div class="flex flex-col md:flex-row w-full h-full min-h-0 overflow-hidden">
    <Sidebar />
    <div
      bind:this={scrollContainer}
      class="flex-1 min-w-0 min-h-0 overflow-auto flex flex-col"
    >
      {@render children()}
      {#if page.url.pathname === "/"}
        <Footer />
      {:else}
        <div class="h-4 shrink-0"></div>
      {/if}
    </div>
    <MobileBottomBar />
  </div>
  <VersionSelectModal bind:game={versionModalGame} />
{/if}
