<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Pill from "#lib/components/ui/Pill.svelte";
  import MenuItem from "#lib/components/ui/MenuItem.svelte";
  import { ART_PLACEHOLDER } from "#lib/art.ts";
  import {
    ChartPie,
    Check,
    ChevronDown,
    Clock,
    Cookie,
    Download,
    Ellipsis,
    Gamepad,
    LoaderCircle,
    Pause,
    Play,
    Plus,
    RotateCw,
    ShareNodes,
    Star,
    Tag,
    Trash,
    User,
    X,
  } from "#lib/components/icons/index.ts";
  import { emulators } from "#lib/emulators.ts";
  import {
    formatBytes,
    formatLastPlayed,
    formatPlaytime,
  } from "#lib/formatUtils.ts";
  import { gameDownload } from "#lib/gameDownload.svelte.ts";
  import { libraryItemUrl, storeItemUrl, tagUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { resolveCollections } from "#lib/discover.ts";
  import CollectionCard from "./store/CollectionCard.svelte";
  import { getTagId } from "#lib/tags.ts";
  import { findGameVersion, getGameVersions } from "#lib/versions.ts";
  import { goto } from "$app/navigation";
  import { tick } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import Obfuscate from "./Obfuscate.svelte";
  import ConfirmDialog from "./ui/ConfirmDialog.svelte";
  import Button from "./ui/Button.svelte";

  import type { CatalogItem } from "#lib/types.ts";

  let { game }: { game: CatalogItem } = $props();

  let optionsMenu = $state<HTMLElement>();

  function removeFromLibrary() {
    storage.uninstall(game.id);
    optionsMenu?.hidePopover();
    goto("/library", { replace: true });
  }
  let versionsMenu = $state<HTMLElement>();
  let isCreditsOpen = $state(false);
  let isVersionsOpen = $state(false);
  let online = $state(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  const isInstalled = $derived(storage.installed.includes(game.id));
  const isActive = $derived(Boolean(storage.active[game.id]));
  const gameVersions = $derived(getGameVersions(game));
  const savedVersionKey = $derived(storage.selectedVersions[game.id] || null);
  const savedVersion = $derived(
    savedVersionKey ? findGameVersion(game, savedVersionKey) : null,
  );

  const downloadedMap = $derived(storage.downloaded[game.id] || {});
  const downloadedEntries = $derived(Object.values(downloadedMap));
  const hasAnyDownloaded = $derived(downloadedEntries.length > 0);
  const singleDownloadedVersion = $derived(
    downloadedEntries.length === 1
      ? findGameVersion(
          game,
          downloadedEntries[0].versionKey || downloadedEntries[0].version,
        )
      : null,
  );
  const effectiveVersion = $derived.by(() => {
    if (!online) {
      if (savedVersion && downloadedMap[savedVersion.key]) {
        return savedVersion;
      }
      return singleDownloadedVersion;
    }
    return savedVersion;
  });
  const activeDownload = $derived(
    gameVersions.length > 0
      ? effectiveVersion
        ? gameDownload.getActive(game.id, effectiveVersion.key)
        : null
      : gameDownload.getActive(game.id),
  );
  const downloadedMeta = $derived(
    gameVersions.length > 0
      ? effectiveVersion
        ? downloadedMap[effectiveVersion.key] || null
        : null
      : downloadedEntries[0] || null,
  );
  const needsVersionChoice = $derived(
    gameVersions.length > 0 && !effectiveVersion,
  );
  const isCurrentVersionDownloaded = $derived(Boolean(downloadedMeta));
  const downloadNeedsUpdate = $derived(
    savedVersion
      ? gameDownload.needsUpdate(game, savedVersion.key)
      : gameVersions.length > 0
        ? false
        : gameDownload.needsUpdate(game),
  );
  const downloadProgress = $derived(
    activeDownload
      ? activeDownload.totalBytes > 0
        ? Math.min(
            100,
            Math.round(
              (activeDownload.loadedBytes / activeDownload.totalBytes) * 100,
            ),
          )
        : activeDownload.totalFiles > 0
          ? Math.round(
              (activeDownload.completedFiles / activeDownload.totalFiles) * 100,
            )
          : 0
      : 0,
  );
  const downloadState = $derived.by(() => {
    if (activeDownload) return "active";
    if (isCurrentVersionDownloaded)
      return downloadNeedsUpdate && online ? "update" : "done";
    return online && !needsVersionChoice ? "idle" : null;
  });

  let downloadPill = $state<HTMLDivElement>();
  let pillAnimation: Animation | undefined;
  let lastPill = { target: "", state: null as string | null };

  async function resizePill(pill: HTMLDivElement) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = pill.getBoundingClientRect().width;
    await tick();
    pillAnimation?.cancel();
    if (!pill.isConnected) return;
    const to = pill.getBoundingClientRect().width;
    if (from === to) return;
    pillAnimation = pill.animate(
      [
        { width: `${from}px`, overflow: "hidden" },
        { width: `${to}px`, overflow: "hidden" },
      ],
      { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }

  $effect.pre(() => {
    const pill = {
      target: `${game.id}:${effectiveVersion?.key ?? ""}`,
      state: downloadState,
    };
    const changed =
      pill.target === lastPill.target && pill.state !== lastPill.state;
    lastPill = pill;
    if (changed && downloadPill) resizePill(downloadPill);
  });

  function motionMs(duration: number) {
    return prefersReducedMotion.current ? 0 : duration;
  }

  function easeOpen(node: HTMLElement) {
    const width = node.offsetWidth;
    const gap = parseFloat(getComputedStyle(node.parentElement!).columnGap);
    return {
      duration: motionMs(200),
      easing: cubicOut,
      css: (t: number) =>
        `overflow: hidden; width: ${t * width}px; margin-left: ${(t - 1) * gap}px; opacity: ${t}`,
    };
  }

  const playDisabled = $derived(!online && !hasAnyDownloaded);

  const catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );

  const currentCollection = $derived(
    resolveCollections(storage.collections || {}, catalogById).find(
      (collection) => collection.items.some((item) => item.id === game.id),
    ),
  );

  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const porterName = $derived.by(() => {
    const raw = game.porter;
    if (!raw) return null;
    const entry = storage.porters?.[raw];
    if (entry?.name) return entry.name;
    return UUID_RE.test(raw) ? null : raw;
  });
</script>

{#snippet tagPills()}
  {#each game.tags as tag}
    <Pill
      onclick={() => {
        if (storage.installed.includes(game.id)) {
          goto("/library?tags=" + JSON.stringify([getTagId(tag)]));
        } else {
          goto(tagUrl(tag));
        }
      }}
    >
      <Obfuscate text={tag} />
    </Pill>
  {/each}
{/snippet}

<svelte:window bind:online />

<div class="p-4 flex flex-col gap-5 md:gap-4 item">
  <div class="w-full md:h-112 flex flex-col gap-4 md:justify-between md:p-4">
    <div
      style={`--hero: url('/cdn/assets/assets/${game.id}/hero.webp'); --art: url("${ART_PLACEHOLDER}")`}
      class="pointer-events-none relative -z-10 -mx-4 -mt-[calc(1rem+var(--spacing-page-inset))] h-[calc(56.25vw+var(--spacing-page-inset))] md:m-0 md:absolute md:left-[calc(var(--sb)-4rem)] md:right-0 md:top-0 md:h-124 [background:linear-gradient(to_bottom,var(--hero-veil)_0%,var(--theme-background)_100%),var(--hero)_center/cover,var(--art),var(--color-secondary)] md:mask-[linear-gradient(to_right,transparent,rgb(0_0_0/0.15)_4rem,rgb(0_0_0/0.5)_8rem,rgb(0_0_0/0.85)_12rem,black_16rem)]"
    ></div>
    <div
      class="hidden md:flex md:relative md:z-10 flex-wrap gap-2 justify-end ml-auto md:-mt-2 md:-mr-2"
    >
      {@render tagPills()}
    </div>
    <div
      class="w-full min-w-0 md:relative md:z-10 flex flex-col gap-3 md:gap-4"
    >
      <h1
        class="text-3xl sm:text-5xl md:text-6xl font-bold md:w-2/3 wrap-break-word"
      >
        <Obfuscate text={game.title} />
      </h1>
      <div
        class="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-2 w-full"
      >
        <div class="flex items-center gap-2 w-full sm:w-auto">
          {#key game.id}
            {#if storage.installed.includes(game.id)}
              <Button
                disabled={playDisabled}
                onclick={() =>
                  isActive
                    ? storage.resumeActive(game.id)
                    : storage.setActive(game.id)}
                class="flex-1 sm:flex-none {needsVersionChoice && !isActive
                  ? 'sm:min-w-42 sm:w-auto px-4'
                  : 'sm:w-42'} justify-center rounded-full"
              >
                <span class="grid items-center justify-items-center">
                  {#if isActive}
                    <span
                      transition:fade={{ duration: motionMs(150) }}
                      class="col-start-1 row-start-1 flex items-center gap-1.5"
                    >
                      <Pause size="20" />
                      <span><Obfuscate text={t("common.resume")} /></span>
                    </span>
                  {:else}
                    <span
                      transition:fade={{ duration: motionMs(150) }}
                      class="col-start-1 row-start-1 flex items-center gap-1.5"
                    >
                      {#if game.id === "db2fd199-a687-4055-818b-6aac58f4f070"}
                        <Cookie size="20" />
                      {:else}
                        <Play size="20" />
                      {/if}
                      <span>
                        <Obfuscate
                          text={needsVersionChoice
                            ? t("versions.choose")
                            : t("common.play")}
                        />
                      </span>
                    </span>
                  {/if}
                </span>
              </Button>
              {#if isActive}
                <div transition:easeOpen class="shrink-0">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("common.close")}
                    onclick={() => storage.quitActive(game.id)}
                    class="rounded-full"
                  >
                    <X size="16" />
                  </Button>
                </div>
              {/if}
              {#if downloadState}
                <div
                  bind:this={downloadPill}
                  class="relative h-9 shrink-0 flex items-stretch rounded-full bg-input/30 border border-input text-sm whitespace-nowrap"
                >
                  {#if activeDownload}
                    <div
                      out:fade={{ duration: 220 }}
                      class="absolute inset-0 rounded-full overflow-hidden pointer-events-none"
                    >
                      <div
                        class="h-full bg-primary/20 transition-[translate] duration-200 ease-out motion-reduce:transition-none"
                        style:translate="{downloadProgress - 100}% 0"
                      ></div>
                    </div>
                  {/if}
                  {#if activeDownload}
                    <div
                      in:fade={{ duration: 150 }}
                      class="relative w-25.5 pl-2.5 pr-1.5 shrink-0 flex items-center justify-between"
                    >
                      <LoaderCircle size="16" class="animate-spin shrink-0" />
                      <span class="w-[4ch] text-center tabular-nums">
                        {downloadProgress}%
                      </span>
                      <button
                        type="button"
                        disabled={activeDownload.canceling}
                        onclick={() =>
                          gameDownload.cancelDownload(
                            game.id,
                            effectiveVersion?.key,
                          )}
                        aria-label={t("game.cancelDownload")}
                        class="size-6 rounded-full flex items-center justify-center hover:bg-secondary cursor-pointer disabled:opacity-50 disabled:cursor-default transition-colors shrink-0"
                      >
                        <X size="16" />
                      </button>
                    </div>
                  {:else if downloadState === "update"}
                    <div in:fade={{ duration: 150 }} class="shrink-0 flex">
                      <Button
                        variant="ghost"
                        onclick={() =>
                          gameDownload.downloadGame(game, savedVersion?.key)}
                        class="h-full rounded-full"
                      >
                        <RotateCw size="16" />
                        <span><Obfuscate text={t("game.update")} /></span>
                      </Button>
                    </div>
                  {:else if downloadState === "done"}
                    <div
                      in:fade={{ duration: 150 }}
                      class="px-3 shrink-0 flex items-center gap-1.5"
                    >
                      <Check size="16" class="shrink-0" />
                      <span class="hidden sm:inline">
                        <Obfuscate text={t("game.downloaded")} />
                      </span>
                      <span class="text-xs text-muted">
                        <Obfuscate
                          text={formatBytes(downloadedMeta?.size ?? 0)}
                        />
                      </span>
                    </div>
                  {:else}
                    <div in:fade={{ duration: 150 }} class="shrink-0 flex">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("common.download")}
                        onclick={() =>
                          gameDownload.downloadGame(game, savedVersion?.key)}
                        class="size-8.5 rounded-full"
                      >
                        <Download size="16" />
                      </Button>
                    </div>
                  {/if}
                </div>
              {/if}
              <Button
                variant="outline"
                size="icon"
                aria-label={t("common.share")}
                onclick={async () =>
                  await navigator.share({
                    title: game.title,
                    url: storeItemUrl(game.id),
                  })}
                class="rounded-full shrink-0"
              >
                <ShareNodes size="16" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                popovertarget="options"
                aria-label={t("game.options")}
                class="[anchor-name:--options-button] rounded-full shrink-0"
              >
                <Ellipsis size="16" />
              </Button>
              <div
                popover="auto"
                id="options"
                bind:this={optionsMenu}
                class="[&:popover-open]:flex flex-col bg-card rounded-lg text-foreground [position-anchor:--options-button]
              [position-area:top_span-left] sm:[position-area:top_span-right] border border-input p-1 mb-2.5 min-w-36"
              >
                {#if storage.favorites.includes(game.id)}
                  <MenuItem
                    onclick={() => {
                      storage.removeFavorite(game.id);
                      optionsMenu?.hidePopover();
                    }}
                  >
                    <Star size="16" variant="solid" />
                    <span><Obfuscate text={t("common.removeFavorite")} /></span>
                  </MenuItem>
                {:else}
                  <MenuItem
                    onclick={() => {
                      storage.addFavorite(game.id);
                      optionsMenu?.hidePopover();
                    }}
                  >
                    <Star size="16" />
                    <span><Obfuscate text={t("common.addFavorite")} /></span>
                  </MenuItem>
                {/if}
                {#if isCurrentVersionDownloaded}
                  <MenuItem
                    onclick={() => {
                      gameDownload.removeDownload(
                        game.id,
                        gameVersions.length > 0 ? effectiveVersion?.key : null,
                      );
                      optionsMenu?.hidePopover();
                    }}
                  >
                    <Trash size="16" />
                    <span><Obfuscate text={t("game.removeDownload")} /></span>
                  </MenuItem>
                {:else if hasAnyDownloaded}
                  <MenuItem
                    onclick={() => {
                      gameDownload.removeDownload(game.id);
                      optionsMenu?.hidePopover();
                    }}
                  >
                    <Trash size="16" />
                    <span><Obfuscate text={t("game.removeDownloads")} /></span>
                  </MenuItem>
                {/if}
                <ConfirmDialog
                  title={t("game.removeFromLibrary")}
                  description={t("game.thisWillPermanentlyRemoveThis")}
                  confirmLabel={t("common.remove")}
                  onconfirm={removeFromLibrary}
                >
                  {#snippet trigger()}
                    <MenuItem>
                      <Trash size="16" />
                      <span>
                        <Obfuscate text={t("common.removeFromLibrary")} />
                      </span>
                    </MenuItem>
                  {/snippet}
                </ConfirmDialog>
              </div>
            {:else}
              <Button
                onclick={() => {
                  storage.install(game.id);
                  goto(libraryItemUrl(game.id), { replace: true });
                }}
                class="flex-1 sm:flex-none sm:w-42 justify-center rounded-full"
              >
                <Plus size="20" />
                <span><Obfuscate text={t("common.addToLibrary")} /></span>
              </Button>
            {/if}
          {/key}
        </div>
        <div
          class="flex flex-wrap lg:flex-nowrap gap-2 lg:ml-auto lg:overflow-x-auto lg:overflow-y-hidden lg:scrollbar-none w-full lg:w-auto"
        >
          <Button
            variant="outline"
            class="h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap cursor-default shrink-0"
          >
            <Clock size="16" />
            <span>
              <Obfuscate
                text={storage.playTime[game.id]?.lastPlayed
                  ? formatLastPlayed(storage.playTime[game.id]?.lastPlayed)
                  : t("game.neverPlayed")}
              />
            </span>
          </Button>
          <Button
            variant="outline"
            class="h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap cursor-default shrink-0"
          >
            <ChartPie size="16" />
            <span>
              <Obfuscate
                text={storage.playTime[game.id]?.playTime
                  ? formatPlaytime(storage.playTime[game.id]?.playTime)
                  : t("game.noPlaytime")}
              />
            </span>
          </Button>
          <Button
            variant="outline"
            popovertarget="credits"
            data-active={isCreditsOpen}
            class="[anchor-name:--credits-button] h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap shrink-0 transition-colors data-[active=true]:bg-secondary data-[active=true]:hover:bg-secondary"
          >
            <User size="16" />
            <span><Obfuscate text={game.developer} /></span>
            <ChevronDown
              size="14"
              class="text-muted transition-transform {isCreditsOpen
                ? 'rotate-180'
                : ''}"
            />
          </Button>
          <div
            popover="auto"
            id="credits"
            ontoggle={(e) => (isCreditsOpen = e.newState === "open")}
            class="[&:popover-open]:flex flex-col bg-card rounded-lg text-foreground [position-anchor:--credits-button]
            [position-area:bottom_span-right] sm:[position-area:bottom_span-left] border border-input p-1.5 mt-2 min-w-44 gap-1 shadow-md"
          >
            <div class="px-2 py-1 flex flex-col">
              <span class="text-xs text-muted">
                <Obfuscate text={t("common.developer")} />
              </span>
              <span class="text-sm font-medium">
                <Obfuscate text={game.developer} />
              </span>
            </div>
            {#if porterName}
              <div class="border-t border-border/60 my-0.5"></div>
              <div class="px-2 py-1 flex flex-col">
                <span class="text-xs text-muted">
                  <Obfuscate text={t("game.porter")} />
                </span>
                <span class="text-sm font-medium">
                  <Obfuscate text={porterName} />
                </span>
              </div>
            {/if}
          </div>
          {#if gameVersions.length > 0}
            <Button
              variant="outline"
              popovertarget="versions"
              data-active={isVersionsOpen}
              class="[anchor-name:--versions-button] h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap shrink-0 data-[active=true]:bg-secondary"
            >
              <Tag size="16" />
              <span>
                <Obfuscate
                  text={!isInstalled
                    ? t("versions.multiple")
                    : effectiveVersion
                      ? effectiveVersion.label
                      : t("versions.choose")}
                />
              </span>
              <ChevronDown size="14" class="text-muted" />
            </Button>
            <div
              popover="auto"
              id="versions"
              bind:this={versionsMenu}
              ontoggle={(e) => (isVersionsOpen = e.newState === "open")}
              class="[&:popover-open]:flex flex-col bg-card rounded-lg text-foreground [position-anchor:--versions-button]
              [position-area:bottom_span-right] sm:[position-area:bottom_span-left] border border-input p-1 mt-2 min-w-48 max-w-72 max-h-72 overflow-y-auto gap-0.5 shadow-md"
            >
              {#each gameVersions as ver (ver.key)}
                {const isSelected = $derived(
                  isInstalled && effectiveVersion?.key === ver.key,
                )}
                {const isVersionDownloaded = $derived(
                  Boolean(downloadedMap[ver.key]),
                )}
                {const isOfflineLocked = $derived(
                  !online && hasAnyDownloaded && !isVersionDownloaded,
                )}
                {#if isInstalled}
                  <MenuItem
                    disabled={Boolean(isOfflineLocked)}
                    onclick={() => {
                      storage.setGameVersion(game.id, ver.key);
                      versionsMenu?.hidePopover();
                    }}
                    class="justify-between gap-3 disabled:opacity-50 disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <div class="min-w-0">
                      <p class="text-sm font-medium truncate">
                        <Obfuscate
                          text={ver.label}
                        />{#if ver.recommended}{" "}<span
                            class="text-xs text-muted font-normal"
                          >
                            <Obfuscate text={t("game.recommended")} />
                          </span>{/if}
                      </p>
                      {#if ver.description}
                        <p class="text-xs text-muted truncate">
                          <Obfuscate text={ver.description} />
                        </p>
                      {/if}
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      {#if isVersionDownloaded}
                        <span
                          class="h-5 px-2 rounded-full bg-input/30 border border-input text-[11px] font-medium flex items-center"
                        >
                          <Obfuscate text={t("game.downloaded")} />
                        </span>
                      {/if}
                      <span class="size-3.5 flex items-center justify-center">
                        {#if isSelected}
                          <Check size="14" />
                        {/if}
                      </span>
                    </div>
                  </MenuItem>
                {:else}
                  <div class="px-2 py-1.5 rounded-md flex flex-col text-left">
                    <p class="text-sm font-medium truncate">
                      <Obfuscate
                        text={ver.label}
                      />{#if ver.recommended}{" "}<span
                          class="text-xs text-muted font-normal"
                        >
                          <Obfuscate text={t("game.recommended")} />
                        </span>{/if}
                    </p>
                    {#if ver.description}
                      <p class="text-xs text-muted truncate">
                        <Obfuscate text={ver.description} />
                      </p>
                    {/if}
                  </div>
                {/if}
              {/each}
            </div>
          {:else if game.version}
            <Button
              variant="outline"
              class="h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap cursor-default shrink-0"
            >
              <Tag size="16" />
              <span><Obfuscate text={game.version} /></span>
            </Button>
          {/if}
          {#if game.emulator}
            <Button
              variant="outline"
              class="h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap cursor-default shrink-0"
            >
              <Gamepad size="16" />
              <span>
                <Obfuscate
                  text={emulators.filter((emu) => emu.id === game.emulator)[0]
                    .title}
                />
              </span>
            </Button>
          {/if}
        </div>
      </div>
    </div>
  </div>
  <div class="w-full md:w-2/3 md:ml-4">
    <p class="text-sm sm:text-base leading-relaxed">
      <Obfuscate text={game.description} />
    </p>
  </div>
  {#if game.tags?.length > 0}
    <div class="flex md:hidden flex-wrap gap-2">
      {@render tagPills()}
    </div>
  {/if}
  {#if currentCollection && currentCollection.items.length > 0}
    <CollectionCard collection={currentCollection} class="sm:w-96 md:ml-4" />
  {/if}
</div>
