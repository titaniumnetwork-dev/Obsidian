<script lang="ts">
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import { checkArtCacheReady } from "#lib/artCache.ts";
  import BackupCard from "#lib/components/settings/BackupCard.svelte";
  import DownloadsCard, {
    totalDownloadedBytes,
  } from "#lib/components/settings/DownloadsCard.svelte";
  import StorageUsage, {
    type UsageItem,
  } from "#lib/components/settings/StorageUsage.svelte";
  import {
    normalize,
    querySiteStatus,
    readOfflineStatus,
    writeOfflineStatus,
  } from "#lib/offlineStatus.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { onMount } from "svelte";

  let online = $state(true);
  let showChecking = $state(false);
  let siteStatus = $state(readOfflineStatus("site"));
  let artStatus = $state(readOfflineStatus("art"));

  async function refreshSiteStatus() {
    const status = await querySiteStatus();
    siteStatus = status ?? normalize({});
    if (status) writeOfflineStatus("site", status);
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

  const siteHidden = $derived(siteStatus.checking && !showChecking);
  const artHidden = $derived(
    artStatus.checking && !storage.artSyncing && !showChecking,
  );

  const downloadCount = $derived(
    Object.values(storage.downloaded).filter(
      (versions) => Object.keys(versions || {}).length > 0,
    ).length,
  );

  const usageItems: UsageItem[] = $derived([
    {
      label: "Downloads",
      bytes: totalDownloadedBytes(storage.downloaded),
      note:
        downloadCount === 0
          ? "Nothing downloaded"
          : `${downloadCount} downloaded`,
    },
    {
      label: "Art",
      bytes: artStatus.bytes,
      hidden: artHidden,
      state:
        storage.artSyncing || artStatus.checking
          ? "busy"
          : artStatus.ready
            ? "ready"
            : "pending",
      note: storage.artSyncing
        ? "Syncing"
        : artStatus.checking
          ? "Checking"
          : artStatus.ready
            ? "Ready offline"
            : storage.catalog.length === 0 && artStatus.total === 0
              ? "Waiting for catalog"
              : `${artStatus.cached} of ${artStatus.total} cached`,
    },
    {
      label: "Site files",
      bytes: siteStatus.bytes,
      hidden: siteHidden,
      state: siteStatus.checking
        ? "busy"
        : siteStatus.ready
          ? "ready"
          : "pending",
      note: siteStatus.checking
        ? "Checking"
        : siteStatus.ready
          ? "Ready offline"
          : siteStatus.total === 0
            ? "Offline cache not active"
            : `${siteStatus.cached} of ${siteStatus.total} cached`,
    },
  ]);
</script>

<svelte:window bind:online />

<div class="flex flex-col gap-6">
  <SettingGroup id="setting-offline" title="Offline">
    <StorageUsage items={usageItems} />
  </SettingGroup>

  <DownloadsCard {online} id="setting-downloads" />

  <SettingGroup id="setting-backups" title="Backups">
    <BackupCard />
  </SettingGroup>
</div>
