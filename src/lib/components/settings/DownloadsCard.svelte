<script lang="ts" module>
  import type {
    CatalogItem,
    DownloadedVersions,
    DownloadMeta,
  } from "#lib/types.ts";
  import type { DownloadTask } from "#lib/gameDownload.svelte.ts";

  export interface DownloadItem {
    key: string;
    versionKey: string;
    active?: DownloadTask;
    meta?: DownloadMeta;
  }

  interface DownloadGroup {
    id: string;
    game: CatalogItem | null;
    items: DownloadItem[];
    totalSize: number;
    latestAt: number;
  }

  export function totalDownloadedBytes(
    downloaded: Record<string, DownloadedVersions>,
  ) {
    return Object.values(downloaded).reduce(
      (sum, versions) =>
        sum +
        Object.values(versions || {}).reduce(
          (inner, meta) => inner + (Number(meta?.size) || 0),
          0,
        ),
      0,
    );
  }
</script>

<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { artFallback } from "#lib/art.ts";
  import {
    Download,
    Gamepad,
    RotateCw,
    Trash,
    X,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import ConfirmDialog from "#lib/components/ui/ConfirmDialog.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import { formatBytes } from "#lib/formatUtils.ts";
  import { gameDownload } from "#lib/gameDownload.svelte.ts";
  import { libraryItemUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { findGameVersion } from "#lib/versions.ts";

  let { online, id }: { online: boolean; id?: string } = $props();

  let clearingDownloads = $state(false);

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

  const groups = $derived.by(() => {
    const byId = new Map<string, DownloadGroup>();
    const groupFor = (id: string) => {
      if (!byId.has(id)) {
        byId.set(id, {
          id,
          game: catalogById.get(id) || null,
          items: [],
          totalSize: 0,
          latestAt: 0,
        });
      }
      return byId.get(id)!;
    };

    for (const entry of activeEntries) {
      const group = groupFor(entry.id);
      group.items.push({
        key: entry.taskKey,
        versionKey: entry.versionKey,
        active: entry.active,
      });
      group.latestAt = Infinity;
    }

    for (const [id, versions] of Object.entries(storage.downloaded)) {
      for (const [versionKey, meta] of Object.entries(versions || {})) {
        if (gameDownload.getActive(id, versionKey)) continue;
        const group = groupFor(id);
        group.items.push({
          key: versionKey,
          versionKey: meta?.versionKey || versionKey,
          meta,
        });
        group.totalSize += Number(meta?.size) || 0;
        group.latestAt = Math.max(group.latestAt, meta?.downloadedAt || 0);
      }
    }

    for (const group of byId.values()) {
      group.items.sort(
        (a, b) =>
          Number(Boolean(b.active)) - Number(Boolean(a.active)) ||
          (b.meta?.downloadedAt || 0) - (a.meta?.downloadedAt || 0),
      );
    }

    return [...byId.values()].sort((a, b) => b.latestAt - a.latestAt);
  });

  function progressPercent(active: DownloadTask) {
    if (active.totalBytes > 0) {
      return Math.min(
        100,
        Math.round((active.loadedBytes / active.totalBytes) * 100),
      );
    }
    return active.totalFiles > 0
      ? Math.round((active.completedFiles / active.totalFiles) * 100)
      : 0;
  }

  function getProgressLabel(active: DownloadTask) {
    if (active.status === "preparing") return t("downloads.preparing");
    if (active.downloadingRuntime) return t("downloads.downloadingRuntime");
    const pct = progressPercent(active);
    return active.totalBytes > 0
      ? t("downloads.progressOf", {
          percent: pct,
          size: formatBytes(active.totalBytes),
        })
      : `${pct}%`;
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
</script>

{#snippet gameThumb(id: string, game: CatalogItem | null)}
  {#if game}
    <img
      {@attach artFallback}
      src="/cdn/assets/assets/{id}/icon.webp"
      alt=""
      class="size-10 rounded-lg object-cover shrink-0"
    />
  {:else}
    <div
      class="size-10 rounded-lg bg-secondary flex items-center justify-center shrink-0"
    >
      <Gamepad size="16" />
    </div>
  {/if}
{/snippet}

{#snippet gameName(id: string, game: CatalogItem | null)}
  <a href={libraryItemUrl(id)} class="font-medium truncate block">
    <Obfuscate text={game?.title || id} />
  </a>
{/snippet}

{#snippet downloadActions(
  id: string,
  game: CatalogItem | null,
  downloadedKey: string,
)}
  {const hasUpdate = $derived(
    game && gameDownload.needsUpdate(game, downloadedKey),
  )}
  <div class="flex items-center gap-1.5 shrink-0">
    {#if hasUpdate && online}
      <Button
        variant="outline"
        size="sm"
        onclick={() => gameDownload.downloadGame(game, downloadedKey)}
      >
        <RotateCw size="14" />
        <span>{t("game.update")}</span>
      </Button>
    {/if}
    <Button
      variant="outline"
      size="icon-sm"
      onclick={() => gameDownload.removeDownload(id, downloadedKey)}
      title={t("downloads.removeDownload")}
      aria-label={t("downloads.removeDownload")}
    >
      <Trash size="14" />
    </Button>
  </div>
{/snippet}

{#snippet itemDetails(
  id: string,
  game: CatalogItem | null,
  item: DownloadItem,
  withName: boolean,
)}
  {const version = $derived(
    game && item.versionKey ? findGameVersion(game, item.versionKey) : null,
  )}
  {const versionLabel = $derived(
    game?.versions ? version?.label || item.versionKey : "",
  )}
  {#if item.active}
    <div class="flex items-baseline justify-between gap-3">
      {#if withName}
        {@render gameName(id, game)}
      {:else}
        <p class="truncate">{versionLabel || item.versionKey}</p>
      {/if}
      <span class="text-xs text-muted tabular-nums shrink-0">
        {getProgressLabel(item.active)}
      </span>
    </div>
    <div class="h-1 rounded-full bg-secondary overflow-hidden">
      <div
        class="h-full rounded-full bg-primary transition-[width]"
        style="width: {progressPercent(item.active)}%"
      ></div>
    </div>
    {#if withName && versionLabel}
      <p class="text-xs text-muted truncate">{versionLabel}</p>
    {/if}
  {:else if withName}
    <div class="min-w-0">
      {@render gameName(id, game)}
      <p class="text-xs text-muted truncate tabular-nums">
        {formatBytes(
          item.meta?.size ?? 0,
        )}{#if versionLabel}{` - ${versionLabel}`}{/if}
      </p>
    </div>
  {:else}
    <div class="min-w-0">
      <p class="truncate">{versionLabel || item.versionKey}</p>
      <p class="text-xs text-muted tabular-nums">
        {formatBytes(item.meta?.size ?? 0)}
      </p>
    </div>
  {/if}
{/snippet}

{#snippet itemActions(id: string, game: CatalogItem | null, item: DownloadItem)}
  {#if item.active}
    <Button
      variant="outline"
      size="icon-sm"
      disabled={item.active.canceling}
      onclick={() => gameDownload.cancelDownload(id, item.versionKey)}
      title={t("downloads.cancelDownload")}
      aria-label={t("downloads.cancelDownload")}
    >
      <X size="14" />
    </Button>
  {:else}
    {@render downloadActions(id, game, item.versionKey)}
  {/if}
{/snippet}

{#snippet removeAll()}
  {#if groups.length > 0}
    <ConfirmDialog
      title={t("downloads.removeAllDownloads")}
      description={t("downloads.removesAllOfflineGamesFrom")}
      confirmLabel={t("downloads.removeAll")}
      onconfirm={clearAllDownloads}
    >
      {#snippet trigger()}
        <Button variant="outline" size="sm" disabled={clearingDownloads}>
          <Trash size="14" />
          <span>{t("downloads.removeAll")}</span>
        </Button>
      {/snippet}
    </ConfirmDialog>
  {/if}
{/snippet}

<SettingGroup {id} title={t("common.downloads")} action={removeAll}>
  {#each groups as { id, game, items, totalSize } (id)}
    {#if items.length === 1}
      <div class="px-4 py-3 flex items-center gap-3">
        {@render gameThumb(id, game)}
        <div class="min-w-0 flex-1 flex flex-col gap-1.5">
          {@render itemDetails(id, game, items[0], true)}
        </div>
        {@render itemActions(id, game, items[0])}
      </div>
    {:else}
      {const downloading = $derived(items.filter((item) => item.active).length)}
      <div class="py-3 flex flex-col gap-1">
        <div class="px-4 flex items-center gap-3">
          {@render gameThumb(id, game)}
          <div class="min-w-0 flex-1">
            {@render gameName(id, game)}
            <p class="text-xs text-muted tabular-nums">
              {[
                totalSize > 0 && formatBytes(totalSize),
                t("downloads.versionCount", { count: items.length }),
                downloading > 0 &&
                  t("downloads.downloadingCount", { count: downloading }),
              ]
                .filter(Boolean)
                .join(" - ")}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon-sm"
            onclick={() => gameDownload.removeDownload(id)}
            title={t("downloads.removeAllVersions")}
            aria-label={t("downloads.removeAllVersions")}
          >
            <Trash size="14" />
          </Button>
        </div>
        <ul class="flex flex-col">
          {#each items as item (item.key)}
            <li
              class="ml-[2.375rem] pl-[1.125rem] pr-4 py-1.5 flex items-center gap-3 border-l border-border"
            >
              <div class="min-w-0 flex-1 flex flex-col gap-1">
                {@render itemDetails(id, game, item, false)}
              </div>
              {@render itemActions(id, game, item)}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  {/each}

  {#if groups.length === 0}
    <div class="p-4 flex items-center gap-3 text-muted">
      <Download size="16" class="shrink-0" />
      <p>
        <Obfuscate text={t("downloads.downloadAGameFromIts")} />
      </p>
    </div>
  {/if}
</SettingGroup>
