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
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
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
  function hasAcceptedGate() {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("ws_ready") === "1";
    } catch {
      return false;
    }
  }

  let gateManualAccept = $state(hasAcceptedGate());
  let gateAccepted = $derived(!data.gateEnabled || gateManualAccept);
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

  let mountedActive = true;
  let workspaceStarted = false;
  let panicListenerBound = false;

  const handlePanicKey = (e) => {
    if (e.code === storage.settings.panicKey) {
      if (storage.settings.panicURL) {
        e.preventDefault();
        window.location.assign(storage.settings.panicURL);
      }
    }
  };

  async function initWorkspace() {
    if (workspaceStarted || !mountedActive) return;
    workspaceStarted = true;

    try {
      const [catalogData, collectionsData, portersData] = await Promise.all([
        data.catalogData?.length ? data.catalogData : fetchClientCatalog(),
        data.collectionsData && Object.keys(data.collectionsData).length > 0
          ? data.collectionsData
          : fetchClientCollections(),
        data.portersData && Object.keys(data.portersData).length > 0
          ? data.portersData
          : fetchClientPorters(),
      ]);

      if (!mountedActive) return;

      await storage.loadStorage(catalogData, collectionsData, portersData);
      if (!mountedActive) return;

      if (navigator.onLine) {
        discordPresence.refreshStatus();
      }
      if (!panicListenerBound) {
        window.addEventListener("keydown", handlePanicKey);
        panicListenerBound = true;
      }

      if (
        navigator.storage?.persist &&
        !(await navigator.storage.persisted())
      ) {
        await navigator.storage.persist();
      }
    } catch (err) {
      workspaceStarted = false;
      console.error("Failed to initialize app storage:", err);
    }
  }

  function handleAcceptGate() {
    try {
      window.localStorage.setItem("ws_ready", "1");
    } catch {}
    document.documentElement.dataset.wsReady = "1";
    gateManualAccept = true;
    initWorkspace();
  }

  onMount(() => {
    mountedActive = true;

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

    if (gateAccepted) {
      initWorkspace();
    }

    return () => {
      mountedActive = false;
      storage.registerVersionPicker(null);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (panicListenerBound) {
        window.removeEventListener("keydown", handlePanicKey);
        panicListenerBound = false;
      }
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

{#if !gateAccepted}
  <main
    data-ws-gate
    class="w-full h-full flex items-center justify-center p-6 bg-background"
  >
    <Card class="w-full max-w-sm shadow-md items-center text-center gap-5">
      <div class="text-lg font-semibold text-foreground tracking-tight">
        Workspace
      </div>
      <Button
        type="button"
        onclick={handleAcceptGate}
        class="w-full h-10 px-4 justify-center font-medium"
      >
        Continue
      </Button>
    </Card>
  </main>
{:else if storage.isLoaded}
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
