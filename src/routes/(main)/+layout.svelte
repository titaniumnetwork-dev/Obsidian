<script>
  import {
    handleBeforeUnload,
    handlePanicKey,
    requestPersistentStorage,
    toasterOptions,
    watchActiveWindows,
  } from "#lib/appShell.js";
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
  import { useWakeLock } from "#lib/wakeLock.svelte.js";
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

  let mounted = $state(false);
  let gateManualAccept = $state(hasAcceptedGate());
  let gateAccepted = $derived(!data.gateEnabled || gateManualAccept);
  const scrollPositions = new Map();

  const scrollKey = (url) => url.pathname + url.search;

  function scrollToTop(behavior) {
    scrollContainer?.scrollTo({ top: 0, behavior });
  }

  beforeNavigate(({ from }) => {
    if (scrollContainer && from?.url) {
      scrollPositions.set(scrollKey(from.url), scrollContainer.scrollTop);
    }
  });

  function revealSetting(id, attempt = 0) {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (!el || !scrollContainer) {
        if (attempt < 20) setTimeout(() => revealSetting(id, attempt + 1), 50);
        return;
      }

      const targetTop = () => {
        const box = scrollContainer.getBoundingClientRect();
        const rect = el.getBoundingClientRect();
        const offset =
          16 +
          (document.querySelector("[data-settings-tabs]")?.offsetHeight ?? 0);
        const top = scrollContainer.scrollTop + rect.top - box.top - offset;
        const max = scrollContainer.scrollHeight - scrollContainer.clientHeight;
        return Math.round(Math.max(0, Math.min(max, top)));
      };

      scrollContainer.scrollTo({ top: targetTop(), behavior: "smooth" });
      setTimeout(() => {
        const top = targetTop();
        if (Math.abs(scrollContainer.scrollTop - top) > 2) {
          scrollContainer.scrollTo({ top, behavior: "smooth" });
        }
      }, 700);

      el.dataset.flash = "true";
      setTimeout(() => delete el.dataset.flash, 1600);
    });
  }

  afterNavigate(({ from, to, type }) => {
    if (!scrollContainer || !to?.url) return;

    if (to.url.hash.startsWith("#setting-")) {
      revealSetting(to.url.hash.slice(1));
      return;
    }

    if (type === "enter") return;

    if (type === "popstate") {
      const saved = scrollPositions.get(scrollKey(to.url)) ?? 0;
      requestAnimationFrame(() => {
        if (scrollContainer) scrollContainer.scrollTop = saved;
        requestAnimationFrame(() => {
          if (scrollContainer && scrollContainer.scrollTop !== saved) {
            scrollContainer.scrollTop = saved;
          }
        });
      });
      return;
    }

    if (from?.url.href === to.url.href) {
      scrollToTop("smooth");
      return;
    }

    scrollToTop("instant");
    requestAnimationFrame(() => scrollToTop("instant"));
  });

  let mountedActive = true;
  let workspaceStarted = false;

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
      requestPersistentStorage();
    } catch (err) {
      workspaceStarted = false;
      console.error("Failed to initialize app storage:", err);
    }
  }

  function handleAcceptGate() {
    try {
      window.localStorage.setItem("ws_ready", "1");
    } catch {}
    gateManualAccept = true;
    initWorkspace();
  }

  onMount(() => {
    mountedActive = true;
    mounted = true;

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
    };
  });

  $effect(watchActiveWindows);

  useWakeLock(() => storage.settings.keepAwake);
</script>

<svelte:window onbeforeunload={handleBeforeUnload} onkeydown={handlePanicKey} />

<Toaster
  position="bottom-right"
  offset={16}
  mobileOffset={{
    left: 12,
    right: 12,
    bottom:
      "calc(4.5rem + max(0.75rem, env(safe-area-inset-bottom) - 0.75rem))",
  }}
  toastOptions={toasterOptions}
/>

{#if mounted && !gateAccepted}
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
  <div
    class="relative flex flex-col md:flex-row w-full h-full max-md:-mt-safe-top max-md:h-[calc(100%+var(--spacing-safe-top))] min-h-0 overflow-hidden [--sb:calc(16rem+2px+0.5rem)] has-[.sidebar[data-collapsed=true]]:[--sb:calc(3rem+2px+0.5rem)]"
  >
    <Sidebar />
    <div
      bind:this={scrollContainer}
      class="relative isolate flex-1 min-w-0 min-h-0 overflow-auto flex flex-col pt-safe-top pb-nav-clearance md:pt-0 md:pb-0 md:-ml-(--sb) md:pl-(--sb) transition-[margin,padding]"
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
