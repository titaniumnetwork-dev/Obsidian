<script>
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
  } from "#lib/components/icons";
  import { emulators } from "#lib/emulators";
  import {
    formatBytes,
    formatLastPlayed,
    formatPlaytime,
  } from "#lib/formatUtils";
  import { gameDownload } from "#lib/gameDownload.svelte.js";
  import {
    itemRouteUrl,
    libraryItemUrl,
    storeItemUrl,
    tagUrl,
  } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte.js";
  import { getTagId } from "#lib/tags.js";
  import { findGameVersion, getGameVersions } from "#lib/versions.js";
  import { goto } from "$app/navigation";
  import Obfuscate from "./Obfuscate.svelte";
  import AlertDialog from "./ui/AlertDialog.svelte";
  import AlertDialogClose from "./ui/AlertDialogClose.svelte";
  import AlertDialogContent from "./ui/AlertDialogContent.svelte";
  import AlertDialogTrigger from "./ui/AlertDialogTrigger.svelte";
  import Button from "./ui/Button.svelte";
  import ContextMenu from "./ui/ContextMenu.svelte";
  import ContextMenuContent from "./ui/ContextMenuContent.svelte";
  import ContextMenuItem from "./ui/ContextMenuItem.svelte";
  import ContextMenuTrigger from "./ui/ContextMenuTrigger.svelte";

  let { data } = $props();

  let optionsMenu = $state();
  let versionsMenu = $state();
  let isCreditsOpen = $state(false);
  let isVersionsOpen = $state(false);
  let online = $state(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  const isInstalled = $derived(storage.installed.includes(data.currentData.id));
  const gameVersions = $derived(getGameVersions(data.currentData));
  const savedVersionKey = $derived(
    storage.selectedVersions[data.currentData.id] || null,
  );
  const savedVersion = $derived(
    savedVersionKey ? findGameVersion(data.currentData, savedVersionKey) : null,
  );

  const downloadedMap = $derived(storage.downloaded[data.currentData.id] || {});
  const downloadedEntries = $derived(Object.values(downloadedMap));
  const hasAnyDownloaded = $derived(downloadedEntries.length > 0);
  const singleDownloadedVersion = $derived(
    downloadedEntries.length === 1
      ? findGameVersion(
          data.currentData,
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
        ? gameDownload.getActive(data.currentData.id, effectiveVersion.key)
        : null
      : gameDownload.getActive(data.currentData.id),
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
      ? gameDownload.needsUpdate(data.currentData, savedVersion.key)
      : gameVersions.length > 0
        ? false
        : gameDownload.needsUpdate(data.currentData),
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
  const playDisabled = $derived(!online && !hasAnyDownloaded);

  const currentCollection = $derived(
    Object.values(storage.collections || {}).find((collection) =>
      collection.items.includes(data.currentData.id),
    ),
  );

  const collectionData = $derived(
    (currentCollection?.items || [])
      .map((item) => storage.catalog.find((i) => i.id === item))
      .filter(Boolean),
  );

  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const porterName = $derived.by(() => {
    const raw = data.currentData.porter;
    if (!raw) return null;
    const entry = storage.porters?.[raw];
    if (entry?.name) return entry.name;
    return UUID_RE.test(raw) ? null : raw;
  });
</script>

{#snippet tagPills()}
  {#each data.currentData.tags as tag}
    <button
      onclick={() => {
        if (storage.installed.includes(data.currentData.id)) {
          goto("/library?tags=" + JSON.stringify([getTagId(tag)]));
        } else {
          goto(tagUrl(tag));
        }
      }}
      class="h-6 px-2.5 py-0.5 text-xs rounded-full bg-secondary flex items-center cursor-pointer"
    >
      <Obfuscate text={tag} />
    </button>
  {/each}
{/snippet}

<svelte:window bind:online />

<div class="p-4 flex flex-col gap-5 md:gap-4 item">
  <div
    class="md:relative w-full md:h-112 flex flex-col gap-4 md:justify-between md:p-4"
  >
    <div
      style={"--hero: url('/cdn/assets/assets/" +
        data.currentData.id +
        "/hero.webp')"}
      class="relative aspect-video w-full md:aspect-auto md:absolute md:inset-0 md:h-full rounded-t-lg border-x border-t border-transparent [background:linear-gradient(to_bottom,var(--color-overlay)_0%,var(--theme-background)_100%)_padding-box,var(--hero)center/cover_padding-box,var(--color-background)]"
    >
      <div
        class="pointer-events-none absolute -inset-x-px -top-px bottom-0 rounded-t-lg border-x border-t border-background mask-[linear-gradient(to_bottom,transparent_50%,black_100%)]"
      ></div>
      <div
        class="pointer-events-none absolute -inset-x-px -top-px bottom-0 rounded-t-lg border-x border-t border-border mask-[linear-gradient(to_bottom,black_50%,transparent_100%)]"
      ></div>
    </div>
    <div
      class="hidden md:flex md:relative md:z-10 flex-wrap gap-2 justify-end ml-auto"
    >
      {@render tagPills()}
    </div>
    <div
      class="w-full min-w-0 md:relative md:z-10 flex flex-col gap-3 md:gap-4"
    >
      <h1
        class="text-3xl sm:text-5xl md:text-6xl font-bold md:w-2/3 wrap-break-word"
      >
        <Obfuscate text={data.currentData.title} />
      </h1>
      <div
        class="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-2 w-full"
      >
        <div class="flex items-center gap-2 w-full sm:w-auto">
          {#if storage.installed.includes(data.currentData.id)}
            {#if storage.active[data.currentData.id]}
              <Button
                disabled={playDisabled}
                onclick={() => storage.resumeActive(data.currentData.id)}
                class="flex-1 sm:flex-none sm:w-42 justify-center rounded-full"
              >
                <Pause size="20" />
                <span><Obfuscate text="Resume" /></span>
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Close"
                onclick={() => storage.quitActive(data.currentData.id)}
                class="rounded-full shrink-0"
              >
                <X size="16" />
              </Button>
            {:else}
              <Button
                disabled={playDisabled}
                onclick={() => storage.setActive(data.currentData.id)}
                class="flex-1 sm:flex-none {needsVersionChoice
                  ? 'sm:min-w-42 sm:w-auto px-4'
                  : 'sm:w-42'} justify-center rounded-full"
              >
                {#if data.currentData.id === "db2fd199-a687-4055-818b-6aac58f4f070"}
                  <Cookie size="20" />
                {:else}
                  <Play size="20" />
                {/if}
                <span>
                  <Obfuscate
                    text={needsVersionChoice ? "Choose a version" : "Play"}
                  />
                </span>
              </Button>
            {/if}
            {#if activeDownload}
              <div
                class="h-9 pl-2.5 pr-1.5 w-26 rounded-full bg-input/30 border border-input flex items-center justify-between text-sm shrink-0"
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
                      data.currentData.id,
                      effectiveVersion?.key,
                    )}
                  aria-label="Cancel download"
                  class="size-6 rounded-full flex items-center justify-center hover:bg-secondary cursor-pointer disabled:opacity-50 disabled:cursor-default transition-colors shrink-0"
                >
                  <X size="16" />
                </button>
              </div>
            {:else if isCurrentVersionDownloaded}
              {#if downloadNeedsUpdate && online}
                <Button
                  variant="outline"
                  onclick={() =>
                    gameDownload.downloadGame(
                      data.currentData,
                      savedVersion?.key,
                    )}
                  class="rounded-full shrink-0"
                >
                  <RotateCw size="16" />
                  <span><Obfuscate text="Update" /></span>
                </Button>
              {:else}
                <div
                  class="h-9 px-3 rounded-full bg-input/30 border border-input flex items-center gap-1.5 text-sm shrink-0"
                >
                  <Check size="16" class="shrink-0" />
                  <span class="hidden sm:inline">
                    <Obfuscate text="Downloaded" />
                  </span>
                  <span class="text-xs text-muted">
                    <Obfuscate text={formatBytes(downloadedMeta.size)} />
                  </span>
                </div>
              {/if}
            {:else if online && !needsVersionChoice}
              <Button
                variant="outline"
                size="icon"
                aria-label="Download"
                onclick={() =>
                  gameDownload.downloadGame(
                    data.currentData,
                    savedVersion?.key,
                  )}
                class="rounded-full shrink-0"
              >
                <Download size="16" />
              </Button>
            {/if}
            <Button
              variant="outline"
              size="icon"
              aria-label="Share"
              onclick={async () =>
                await navigator.share({
                  title: data.currentData.title,
                  url: storeItemUrl(data.currentData.id),
                })}
              class="rounded-full shrink-0"
            >
              <ShareNodes size="16" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              popovertarget="options"
              aria-label="Options"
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
              {#if storage.favorites.includes(data.currentData.id)}
                <button
                  onclick={() =>
                    storage.removeFavorite(data.currentData.id) &
                    optionsMenu.hidePopover()}
                  class="px-2 py-1.5 gap-2 rounded-md cursor-pointer transition-colors bg-card hover:bg-secondary flex items-center text-sm"
                >
                  <Star size="16" variant="solid" />
                  <span><Obfuscate text="Remove Favorite" /></span>
                </button>
              {:else}
                <button
                  onclick={() =>
                    storage.addFavorite(data.currentData.id) &
                    optionsMenu.hidePopover()}
                  class="px-2 py-1.5 gap-2 rounded-md cursor-pointer transition-colors bg-card hover:bg-secondary flex items-center text-sm"
                >
                  <Star size="16" />
                  <span><Obfuscate text="Add Favorite" /></span>
                </button>
              {/if}
              {#if isCurrentVersionDownloaded}
                <button
                  onclick={() => {
                    gameDownload.removeDownload(
                      data.currentData.id,
                      gameVersions.length > 0 ? effectiveVersion?.key : null,
                    );
                    optionsMenu.hidePopover();
                  }}
                  class="px-2 py-1.5 gap-2 rounded-md cursor-pointer transition-colors bg-card hover:bg-secondary flex items-center text-sm"
                >
                  <Trash size="16" />
                  <span><Obfuscate text="Remove Download" /></span>
                </button>
              {:else if hasAnyDownloaded}
                <button
                  onclick={() => {
                    gameDownload.removeDownload(data.currentData.id);
                    optionsMenu.hidePopover();
                  }}
                  class="px-2 py-1.5 gap-2 rounded-md cursor-pointer transition-colors bg-card hover:bg-secondary flex items-center text-sm"
                >
                  <Trash size="16" />
                  <span><Obfuscate text="Remove Downloads" /></span>
                </button>
              {/if}
              <AlertDialog>
                <AlertDialogTrigger>
                  <button
                    class="px-2 py-1.5 gap-2 rounded-md cursor-pointer transition-colors bg-card hover:bg-secondary flex items-center text-sm outline-none"
                  >
                    <Trash size="16" />
                    <span><Obfuscate text="Remove from Library" /></span>
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent class="items-center text-center">
                  <div class="flex flex-col items-center gap-1.5">
                    <p class="font-medium">Remove from Library?</p>
                    <p class="text-sm text-muted">
                      This will permanently remove this <Obfuscate text="game"
                      ></Obfuscate>. All data and stats will be deleted.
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
                    <Button
                      size="sm"
                      class="flex-1 justify-center"
                      onclick={() =>
                        storage.uninstall(data.currentData.id) &
                        optionsMenu.hidePopover() &
                        goto("/library")}
                    >
                      Remove
                    </Button>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          {:else}
            <Button
              onclick={() =>
                storage.install(data.currentData.id) &
                goto(libraryItemUrl(data.currentData.id))}
              class="flex-1 sm:flex-none sm:w-42 justify-center rounded-full"
            >
              <Plus size="20" />
              <span><Obfuscate text="Add to Library" /></span>
            </Button>
          {/if}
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
                text={storage.playTime[data.currentData.id]?.lastPlayed
                  ? formatLastPlayed(
                      storage.playTime[data.currentData.id]?.lastPlayed,
                    )
                  : "Never Played"}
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
                text={storage.playTime[data.currentData.id]?.playTime
                  ? formatPlaytime(
                      storage.playTime[data.currentData.id]?.playTime,
                    )
                  : "No Playtime"}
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
            <span><Obfuscate text={data.currentData.developer} /></span>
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
                <Obfuscate text="Developer" />
              </span>
              <span class="text-sm font-medium">
                <Obfuscate text={data.currentData.developer} />
              </span>
            </div>
            {#if porterName}
              <div class="border-t border-border/60 my-0.5"></div>
              <div class="px-2 py-1 flex flex-col">
                <span class="text-xs text-muted">
                  <Obfuscate text="Porter" />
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
                    ? "Multiple Versions"
                    : effectiveVersion
                      ? effectiveVersion.label
                      : "Choose a version"}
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
                {@const isSelected =
                  isInstalled && effectiveVersion?.key === ver.key}
                {@const isVersionDownloaded = Boolean(downloadedMap[ver.key])}
                {@const isOfflineLocked =
                  !online && hasAnyDownloaded && !isVersionDownloaded}
                {#if isInstalled}
                  <button
                    type="button"
                    disabled={Boolean(isOfflineLocked)}
                    onclick={() => {
                      storage.setGameVersion(data.currentData.id, ver.key);
                      versionsMenu?.hidePopover();
                    }}
                    class="px-2 py-1.5 rounded-md cursor-pointer transition-colors bg-card hover:bg-secondary disabled:opacity-50 disabled:cursor-default disabled:hover:bg-card flex items-center justify-between gap-3 text-left"
                  >
                    <div class="min-w-0">
                      <p class="text-sm font-medium truncate">
                        <Obfuscate
                          text={ver.label}
                        />{#if ver.recommended}{" "}<span
                            class="text-xs text-muted font-normal"
                          >
                            <Obfuscate text="(recommended)" />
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
                          <Obfuscate text="Downloaded" />
                        </span>
                      {/if}
                      <span class="size-3.5 flex items-center justify-center">
                        {#if isSelected}
                          <Check size="14" />
                        {/if}
                      </span>
                    </div>
                  </button>
                {:else}
                  <div class="px-2 py-1.5 rounded-md flex flex-col text-left">
                    <p class="text-sm font-medium truncate">
                      <Obfuscate
                        text={ver.label}
                      />{#if ver.recommended}{" "}<span
                          class="text-xs text-muted font-normal"
                        >
                          <Obfuscate text="(recommended)" />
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
          {:else if data.currentData.version}
            <Button
              variant="outline"
              class="h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap cursor-default shrink-0"
            >
              <Tag size="16" />
              <span><Obfuscate text={data.currentData.version} /></span>
            </Button>
          {/if}
          {#if data.currentData.emulator}
            <Button
              variant="outline"
              class="h-8 px-2.5 text-xs md:h-9 md:text-sm whitespace-nowrap cursor-default shrink-0"
            >
              <Gamepad size="16" />
              <span>
                <Obfuscate
                  text={emulators.filter(
                    (emu) => emu.id === data.currentData.emulator,
                  )[0].title}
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
      <Obfuscate text={data.currentData.description} />
    </p>
  </div>
  {#if data.currentData.tags?.length > 0}
    <div class="flex md:hidden flex-wrap gap-2">
      {@render tagPills()}
    </div>
  {/if}
  {#if currentCollection && collectionData.length > 0}
    <div class="flex flex-col gap-2 md:ml-4">
      <h2 class="text-lg font-semibold">
        <Obfuscate text={`${currentCollection.title} Collection`} />
      </h2>
      <div class="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
        {#each collectionData as item (item.id)}
          {@const itemInstalled = storage.installed.includes(item.id)}
          <ContextMenu>
            <ContextMenuTrigger>
              <a
                href={itemRouteUrl(item.id, itemInstalled)}
                class="cursor-pointer h-12 w-full sm:w-auto sm:max-w-60 rounded-md text-sm flex items-center justify-between p-2 gap-2 bg-input/30 whitespace-nowrap border border-input"
              >
                <div class="flex gap-2 items-center overflow-hidden">
                  <img
                    draggable="false"
                    alt=""
                    class="size-8 rounded-sm shrink-0"
                    src={"/cdn/assets/assets/" + item.id + "/icon.webp"}
                  />
                  <span class="overflow-hidden text-ellipsis">
                    <Obfuscate text={item.title} />
                  </span>
                </div>
              </a>
            </ContextMenuTrigger>
            <ContextMenuContent>
              {#if storage.installed.includes(item.id)}
                <ContextMenuItem onclick={() => goto(libraryItemUrl(item.id))}>
                  <Check size="16" />
                  <span>View in Library</span>
                </ContextMenuItem>
                <AlertDialog>
                  <AlertDialogTrigger>
                    <ContextMenuItem>
                      <Trash size="16" />
                      <span>Remove from Library</span>
                    </ContextMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent class="items-center text-center">
                    <div class="flex flex-col items-center gap-1.5">
                      <p class="font-medium">Remove from Library?</p>
                      <p class="text-sm text-muted">
                        This will permanently remove this <Obfuscate text="game"
                        ></Obfuscate>. All data and stats will be deleted.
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
                      <Button
                        size="sm"
                        class="flex-1 justify-center"
                        onclick={() => {
                          if (storage.active[item.id]) {
                            storage.quitActive(item.id);
                          }

                          storage.uninstall(item.id);
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
              {:else}
                <ContextMenuItem onclick={() => storage.install(item.id)}>
                  <Plus size="16" />
                  <span>Add to Library</span>
                </ContextMenuItem>
              {/if}
            </ContextMenuContent>
          </ContextMenu>
        {/each}
      </div>
    </div>
  {/if}
</div>
