<script>
  import { checkArtCacheReady } from "#lib/artCache.js";
  import {
    Check,
    Download,
    Gamepad,
    LoaderCircle,
    RotateCw,
    Trash,
    Upload,
    X,
  } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import AlertDialog from "#lib/components/ui/AlertDialog.svelte";
  import AlertDialogClose from "#lib/components/ui/AlertDialogClose.svelte";
  import AlertDialogContent from "#lib/components/ui/AlertDialogContent.svelte";
  import AlertDialogTrigger from "#lib/components/ui/AlertDialogTrigger.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import { formatBytes } from "#lib/formatUtils";
  import { gameDownload } from "#lib/gameDownload.svelte.js";
  import { libraryItemUrl } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte";
  import { findGameVersion } from "#lib/versions.js";
  import { refreshAll } from "$app/navigation";
  import { onMount } from "svelte";

  const DATA_KEYS = [
    "settings",
    "installed",
    "playTime",
    "favorites",
    "theme",
    "rounding",
    "hiddenThemes",
    "selectedVersions",
    "rememberVersionChoice",
  ];

  const CACHE_META_KEYS = [
    "downloaded",
    "obsidian:missing-art",
    "obsidian:home-art-ids",
    "obsidian:offline-status",
  ];

  const GAME_DATA_EXCLUDE_KEYS = [...DATA_KEYS, ...CACHE_META_KEYS];
  const OFFLINE_STATUS_KEY = "obsidian:offline-status";

  function readOfflineStatus(kind) {
    const fallback = {
      checking: true,
      ready: false,
      cached: 0,
      total: 0,
      bytes: 0,
    };
    if (typeof window === "undefined") return fallback;
    try {
      const raw = localStorage.getItem(OFFLINE_STATUS_KEY);
      if (!raw) return fallback;
      const entry = JSON.parse(raw)?.[kind];
      if (!entry || typeof entry !== "object") return fallback;
      return {
        checking: false,
        ready: Boolean(entry.ready),
        cached: Number(entry.cached) || 0,
        total: Number(entry.total) || 0,
        bytes: Number(entry.bytes) || 0,
      };
    } catch {
      return fallback;
    }
  }

  function writeOfflineStatus(kind, value) {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(OFFLINE_STATUS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const next = parsed && typeof parsed === "object" ? { ...parsed } : {};
      next[kind] = {
        ready: Boolean(value.ready),
        cached: Number(value.cached) || 0,
        total: Number(value.total) || 0,
        bytes: Number(value.bytes) || 0,
      };
      localStorage.setItem(OFFLINE_STATUS_KEY, JSON.stringify(next));
    } catch {}
  }

  let backupLibsPromise = null;
  let online = $state(true);
  let clearingDownloads = $state(false);
  let showChecking = $state(false);
  let siteStatus = $state(readOfflineStatus("site"));
  let artStatus = $state(readOfflineStatus("art"));

  const catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );

  const activeEntries = $derived(
    Object.entries(gameDownload.active).map(([taskKey, active]) => ({
      taskKey,
      id: active.id,
      versionKey: active.versionKey,
      active,
      game: catalogById.get(active.id) || null,
    })),
  );

  const downloadedGames = $derived(
    Object.entries(storage.downloaded)
      .map(([id, versions]) => {
        const entries = Object.entries(versions || {})
          .filter(([versionKey]) => !gameDownload.getActive(id, versionKey))
          .map(([versionKey, meta]) => ({ versionKey, meta }))
          .sort(
            (a, b) => (b.meta?.downloadedAt || 0) - (a.meta?.downloadedAt || 0),
          );
        const totalSize = entries.reduce(
          (sum, entry) => sum + (Number(entry.meta?.size) || 0),
          0,
        );
        const latestAt = entries[0]?.meta?.downloadedAt || 0;
        return {
          id,
          game: catalogById.get(id) || null,
          entries,
          totalSize,
          latestAt,
        };
      })
      .filter((group) => group.entries.length > 0)
      .sort((a, b) => b.latestAt - a.latestAt),
  );

  const downloadedBytes = $derived(
    Object.values(storage.downloaded).reduce(
      (sum, versions) =>
        sum +
        Object.values(versions || {}).reduce(
          (inner, meta) => inner + (Number(meta?.size) || 0),
          0,
        ),
      0,
    ),
  );

  async function refreshSiteStatus() {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      siteStatus = {
        checking: false,
        ready: false,
        cached: 0,
        total: 0,
        bytes: 0,
      };
      return;
    }

    let worker = navigator.serviceWorker.controller;
    if (!worker) {
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);
        worker = reg?.active || null;
      } catch {
        worker = null;
      }
    }

    if (!worker) {
      siteStatus = {
        checking: false,
        ready: false,
        cached: 0,
        total: 0,
        bytes: 0,
      };
      return;
    }

    const res = await new Promise((resolve) => {
      const channel = new MessageChannel();
      const timeout = setTimeout(() => {
        channel.port1.close();
        resolve({ ready: false, cached: 0, total: 0, bytes: 0 });
      }, 2500);

      channel.port1.onmessage = (event) => {
        clearTimeout(timeout);
        channel.port1.close();
        resolve(event.data || { ready: false, cached: 0, total: 0, bytes: 0 });
      };

      worker.postMessage({ type: "GET_OFFLINE_STATUS" }, [channel.port2]);
    });

    siteStatus = {
      checking: false,
      ready: Boolean(res.ready),
      cached: Number(res.cached) || 0,
      total: Number(res.total) || 0,
      bytes: Number(res.bytes) || 0,
    };
    writeOfflineStatus("site", siteStatus);
  }

  let artCheckSeq = 0;

  function getInstalledIdsForCheck() {
    if (storage.isLoaded) return storage.installed;
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem("installed");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async function refreshArtStatus() {
    const seq = ++artCheckSeq;
    const installedIds = getInstalledIdsForCheck();
    const res = await checkArtCacheReady([
      { cacheName: "library-assets", ids: installedIds },
      { cacheName: "home-assets", ids: storage.getHomeArtIds() },
    ]);
    if (seq !== artCheckSeq) return;

    const loaded = storage.isLoaded && !storage.artPending;
    if (!loaded && !(res.ready && res.total > 0) && navigator.onLine) {
      return;
    }

    artStatus = {
      checking: false,
      ready: (storage.catalog.length > 0 || res.total > 0) && res.ready,
      cached: res.cached,
      total: res.total,
      bytes: Number(res.bytes) || 0,
    };
    writeOfflineStatus("art", artStatus);
  }

  onMount(() => {
    online = navigator.onLine;
    const checkingTimer = setTimeout(() => {
      showChecking = true;
    }, 150);

    refreshSiteStatus();
    refreshArtStatus();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        refreshSiteStatus,
      );
      return () => {
        clearTimeout(checkingTimer);
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          refreshSiteStatus,
        );
      };
    }

    return () => clearTimeout(checkingTimer);
  });

  $effect(() => {
    if (!storage.isLoaded || storage.artPending) return;
    storage.artRevision;
    storage.catalog.length;
    storage.installed.length;
    refreshArtStatus();
  });

  function getProgressLabel(active) {
    if (active.status === "preparing") return "Preparing...";
    if (active.downloadingRuntime) return "Downloading runtime...";
    const pct =
      active.totalBytes > 0
        ? Math.min(
            100,
            Math.round((active.loadedBytes / active.totalBytes) * 100),
          )
        : active.totalFiles > 0
          ? Math.round((active.completedFiles / active.totalFiles) * 100)
          : 0;
    return active.totalBytes > 0
      ? `${pct}% (${formatBytes(active.loadedBytes)} / ${formatBytes(active.totalBytes)})`
      : `${pct}%`;
  }

  async function removeDownloadedGame(id, versionKey = null) {
    await gameDownload.removeDownload(id, versionKey);
  }

  async function clearAllDownloads() {
    if (clearingDownloads) return;
    clearingDownloads = true;
    try {
      const ids = new Set([
        ...Object.values(gameDownload.active).map((entry) => entry.id),
        ...Object.keys(storage.downloaded),
      ]);
      await Promise.all([...ids].map((id) => gameDownload.removeDownload(id)));
    } finally {
      clearingDownloads = false;
    }
  }

  function loadBackupLibs() {
    if (import.meta.env.SSR) return Promise.resolve(null);
    if (!backupLibsPromise) {
      backupLibsPromise = Promise.all([
        import("#lib/cbor-x"),
        import("#lib/little-export.js"),
      ])
        .then(([cborMod, exportMod]) => ({
          CBOR: cborMod.default,
          LittleExport: exportMod.default,
        }))
        .catch((err) => {
          backupLibsPromise = null;
          throw err;
        });
    }
    return backupLibsPromise;
  }

  async function uploadBackup(file) {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.importData({
      source: file,
      download: true,
      encoder: new CBOR.Encoder(),
    });

    await storage.loadStorage(storage.catalog);
    await refreshAll();
  }

  async function downloadBackup() {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.exportData({
      fileName: "Obsidian Backup",
      cache: false,
      exclude: {
        localStorage: CACHE_META_KEYS,
      },
      decoder: new CBOR.Decoder(),
    });
  }

  async function uploadData(file) {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.importData({
      source: file,
      localStorage: true,
      cookies: false,
      idb: false,
      opfs: false,
      cache: false,
      sessionStorage: false,
      download: true,
      include: {
        localStorage: DATA_KEYS,
      },
      encoder: new CBOR.Encoder(),
    });

    await storage.loadStorage(storage.catalog);
    await refreshAll();
  }

  async function downloadData() {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.exportData({
      fileName: "Obsidian Data",
      localStorage: true,
      cookies: false,
      idb: false,
      opfs: false,
      cache: false,
      sessionStorage: false,
      download: true,
      include: {
        localStorage: DATA_KEYS,
      },
      decoder: new CBOR.Decoder(),
    });
  }

  async function uploadGData(file) {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.importData({
      source: file,
      download: true,
      exclude: {
        localStorage: GAME_DATA_EXCLUDE_KEYS,
      },
      encoder: new CBOR.Encoder(),
    });
  }

  async function downloadGData() {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.exportData({
      fileName: "Obsidian Game Data",
      cache: false,
      exclude: {
        localStorage: GAME_DATA_EXCLUDE_KEYS,
      },
      decoder: new CBOR.Decoder(),
    });
  }
</script>

<svelte:window bind:online />

{#snippet gameThumb(id, game)}
  {#if game}
    <img
      src="/cdn/assets/assets/{id}/icon.webp"
      alt=""
      class="size-9 rounded-lg object-cover shrink-0"
    />
  {:else}
    <div
      class="size-9 rounded-lg bg-secondary flex items-center justify-center shrink-0"
    >
      <Gamepad size="16" />
    </div>
  {/if}
{/snippet}

{#snippet downloadActions(id, game, downloadedKey)}
  {@const hasUpdate = game && gameDownload.needsUpdate(game, downloadedKey)}
  <div class="flex items-center gap-2 shrink-0">
    {#if hasUpdate && online}
      <Button
        variant="outline"
        size="sm"
        onclick={() => gameDownload.downloadGame(game, downloadedKey)}
        title="Update download"
      >
        <RotateCw size="14" />
        <span class="hidden sm:inline">Update</span>
      </Button>
    {/if}
    <Button
      variant="outline"
      size="sm"
      onclick={() => removeDownloadedGame(id, downloadedKey)}
      title="Remove download"
      aria-label="Remove download"
    >
      <Trash size="14" />
      <span class="hidden sm:inline">Remove</span>
    </Button>
  </div>
{/snippet}

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Card size="sm" class="md:col-span-2">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="font-medium">Downloads</p>
        <p class="text-sm text-muted">
          {#if downloadedBytes > 0}
            {formatBytes(downloadedBytes)} used
          {:else}
            <Obfuscate text="Offline games saved in your browser" />
          {/if}
        </p>
      </div>
      {#if downloadedGames.length > 0 || activeEntries.length > 0}
        <AlertDialog>
          <AlertDialogTrigger>
            <Button variant="outline" size="sm" disabled={clearingDownloads}>
              <Trash size="14" />
              <span>Remove All</span>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent class="items-center text-center">
            <div class="flex flex-col items-center gap-1.5">
              <p class="font-medium">Remove all downloads?</p>
              <p class="text-sm text-muted">
                <Obfuscate
                  text="Removes all offline games from your browser. Your library and saves stay intact."
                />
              </p>
            </div>
            <div class="w-full flex gap-2">
              <AlertDialogClose>
                <Button
                  variant="outline"
                  size="sm"
                  class="outline-none flex-1 justify-center bg-secondary"
                >
                  Cancel
                </Button>
              </AlertDialogClose>
              <AlertDialogClose>
                <Button
                  size="sm"
                  class="flex-1 justify-center"
                  onclick={clearAllDownloads}
                >
                  Remove All
                </Button>
              </AlertDialogClose>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      {/if}
    </div>

    {#if activeEntries.length > 0 || downloadedGames.length > 0}
      <div class="border-t border-border divide-y divide-border">
        {#each activeEntries as { taskKey, id, versionKey, active, game } (taskKey)}
          {@const activeVer =
            game && versionKey ? findGameVersion(game, versionKey) : null}
          <div
            class="py-2.5 first:pt-3 last:pb-0 flex items-center justify-between gap-3"
          >
            <div class="flex items-center gap-3 min-w-0">
              {@render gameThumb(id, game)}
              <div class="min-w-0">
                <a
                  href={libraryItemUrl(id)}
                  class="text-sm font-medium truncate block"
                >
                  <Obfuscate text={game?.title || id} />
                </a>
                <p class="text-xs text-muted">
                  {#if game?.versions && (activeVer?.label || versionKey)}{activeVer?.label ||
                      versionKey}{" - "}{/if}{getProgressLabel(active)}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={active.canceling}
              onclick={() => gameDownload.cancelDownload(id, versionKey)}
              title="Cancel download"
              aria-label="Cancel download"
            >
              <X size="14" />
              <span class="hidden sm:inline">Cancel</span>
            </Button>
          </div>
        {/each}

        {#each downloadedGames as { id, game, entries, totalSize } (id)}
          {#if entries.length === 1}
            {@const { versionKey, meta } = entries[0]}
            {@const downloadedKey =
              meta.versionKey || versionKey || meta.version}
            {@const downloadedVer = game
              ? findGameVersion(game, downloadedKey)
              : null}
            <div
              class="py-2.5 first:pt-3 last:pb-0 flex items-center justify-between gap-3"
            >
              <div class="flex items-center gap-3 min-w-0">
                {@render gameThumb(id, game)}
                <div class="min-w-0">
                  <a
                    href={libraryItemUrl(id)}
                    class="text-sm font-medium truncate block"
                  >
                    <Obfuscate text={game?.title || id} />
                  </a>
                  <p class="text-xs text-muted">
                    {#if game?.versions}{downloadedVer?.label ||
                        downloadedKey}{" - "}{/if}{formatBytes(meta.size)}
                  </p>
                </div>
              </div>
              {@render downloadActions(id, game, downloadedKey)}
            </div>
          {:else}
            <div class="py-2.5 first:pt-3 last:pb-0 flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  {@render gameThumb(id, game)}
                  <div class="min-w-0">
                    <a
                      href={libraryItemUrl(id)}
                      class="text-sm font-medium truncate block"
                    >
                      <Obfuscate text={game?.title || id} />
                    </a>
                    <p class="text-xs text-muted">
                      {entries.length} versions{" - "}{formatBytes(totalSize)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onclick={() => removeDownloadedGame(id)}
                  title="Remove all versions"
                  aria-label="Remove all versions"
                >
                  <Trash size="14" />
                  <span class="hidden sm:inline">Remove All</span>
                </Button>
              </div>
              <div
                class="rounded-lg border border-border bg-secondary/30 divide-y divide-border"
              >
                {#each entries as { versionKey, meta } (versionKey)}
                  {@const downloadedKey =
                    meta.versionKey || versionKey || meta.version}
                  {@const downloadedVer = game
                    ? findGameVersion(game, downloadedKey)
                    : null}
                  <div
                    class="px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <div class="min-w-0">
                      <p class="text-sm font-medium truncate">
                        {downloadedVer?.label || downloadedKey}
                      </p>
                      <p class="text-xs text-muted">
                        {formatBytes(meta.size)}
                      </p>
                    </div>
                    {@render downloadActions(id, game, downloadedKey)}
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        {/each}
      </div>
    {:else}
      <p class="text-sm text-muted">
        <Obfuscate text="No downloaded games" />
      </p>
    {/if}
  </Card>

  <Card size="sm" class="gap-3">
    <div class="flex items-center justify-between gap-3">
      <p class="font-medium">Site Assets</p>
      <div
        class="h-7 w-26 px-2.5 rounded-full bg-input/30 border border-input text-xs font-medium flex items-center justify-center gap-1.5 shrink-0 {siteStatus.checking &&
        !showChecking
          ? 'opacity-0'
          : ''}"
      >
        {#if siteStatus.checking}
          <LoaderCircle size="14" class="animate-spin shrink-0" />
          <span>Checking</span>
        {:else if siteStatus.ready}
          <Check size="14" class="shrink-0" />
          <span>Ready</span>
        {:else}
          <X size="14" class="shrink-0" />
          <span>Not Ready</span>
        {/if}
      </div>
    </div>
    <div
      class="text-sm text-muted {siteStatus.checking && !showChecking
        ? 'opacity-0'
        : ''}"
    >
      <p class="truncate">
        {#if siteStatus.checking}
          Checking offline cache...
        {:else if siteStatus.ready}
          All site assets ready for offline
        {:else if siteStatus.total === 0}
          Offline cache not active
        {:else}
          {siteStatus.cached} of {siteStatus.total} cached
        {/if}
      </p>
      <p class="tabular-nums">
        {#if siteStatus.checking}
          Calculating usage...
        {:else}
          {formatBytes(siteStatus.bytes)} used
        {/if}
      </p>
    </div>
  </Card>

  <Card size="sm" class="gap-3">
    <div class="flex items-center justify-between gap-3">
      <p class="font-medium">Art Assets</p>
      <div
        class="h-7 w-26 px-2.5 rounded-full bg-input/30 border border-input text-xs font-medium flex items-center justify-center gap-1.5 shrink-0 {artStatus.checking &&
        !storage.artSyncing &&
        !showChecking
          ? 'opacity-0'
          : ''}"
      >
        {#if storage.artSyncing}
          <LoaderCircle size="14" class="animate-spin shrink-0" />
          <span>Syncing</span>
        {:else if artStatus.checking}
          <LoaderCircle size="14" class="animate-spin shrink-0" />
          <span>Checking</span>
        {:else if artStatus.ready}
          <Check size="14" class="shrink-0" />
          <span>Ready</span>
        {:else}
          <X size="14" class="shrink-0" />
          <span>Not Ready</span>
        {/if}
      </div>
    </div>
    <div
      class="text-sm text-muted {artStatus.checking &&
      !storage.artSyncing &&
      !showChecking
        ? 'opacity-0'
        : ''}"
    >
      <p class="truncate">
        {#if storage.artSyncing}
          Syncing art assets...
        {:else if artStatus.checking}
          Checking art cache...
        {:else if artStatus.ready}
          All art assets ready for offline
        {:else if storage.catalog.length === 0 && artStatus.total === 0}
          Waiting for catalog
        {:else}
          {artStatus.cached} of {artStatus.total} cached
        {/if}
      </p>
      <p class="tabular-nums">
        {#if storage.artSyncing || artStatus.checking}
          Calculating usage...
        {:else}
          {formatBytes(artStatus.bytes)} used
        {/if}
      </p>
    </div>
  </Card>

  <Card size="sm" class="md:col-span-2">
    <div>
      <p class="font-medium">Backup</p>
      <p class="text-sm text-muted">
        Keep a local Obsidian backup. Your library, settings, and save data
      </p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="w-full sm:w-auto">
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) => e.currentTarget.nextElementSibling.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">Upload Backup</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept=".tar.gz"
          onchange={async (e) => {
            const file = e.target.files[0];
            e.target.value = "";
            if (file) {
              uploadBackup(file);
            }
          }}
        />
      </div>
      <Button
        onclick={() => downloadBackup()}
        variant="outline"
        class="w-full sm:w-auto justify-center"
      >
        <Download size="16" />
        <span>Download Backup</span>
      </Button>
    </div>
  </Card>

  <Card size="sm">
    <div>
      <p class="font-medium">Data</p>
      <p class="text-sm text-muted">Your entire library and settings</p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="w-full sm:w-auto">
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) => e.currentTarget.nextElementSibling.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">Upload Data</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept=".tar.gz"
          onchange={async (e) => {
            const file = e.target.files[0];
            e.target.value = "";
            if (file) {
              uploadData(file);
            }
          }}
        />
      </div>
      <Button
        onclick={() => downloadData()}
        variant="outline"
        class="w-full sm:w-auto justify-center"
      >
        <Download size="16" />
        <span>Download Data</span>
      </Button>
    </div>
  </Card>

  <Card size="sm">
    <div>
      <p class="font-medium"><Obfuscate text="Game Data" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="All save data from games" />
      </p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="w-full sm:w-auto">
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) => e.currentTarget.nextElementSibling.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">
            <Obfuscate text="Upload Game Data" />
          </span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept=".tar.gz"
          onchange={async (e) => {
            const file = e.target.files[0];
            e.target.value = "";
            if (file) {
              uploadGData(file);
            }
          }}
        />
      </div>
      <Button
        onclick={() => downloadGData()}
        variant="outline"
        class="w-full sm:w-auto justify-center"
      >
        <Download size="16" />
        <span><Obfuscate text="Download Game Data" /></span>
      </Button>
    </div>
  </Card>
</div>
