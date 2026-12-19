<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { artFallback } from "#lib/art.ts";
  import {
    Calculator,
    Check,
    ChevronRight,
    Copy,
    Pause,
    Search,
    Settings,
  } from "#lib/components/icons/index.ts";
  import KenneyKeyboardIcon from "#lib/components/KenneyKeyboardIcon.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Command from "#lib/components/ui/Command.svelte";
  import CommandContent from "#lib/components/ui/CommandContent.svelte";
  import CommandEmpty from "#lib/components/ui/CommandEmpty.svelte";
  import CommandFooter from "#lib/components/ui/CommandFooter.svelte";
  import CommandGroup from "#lib/components/ui/CommandGroup.svelte";
  import CommandInput from "#lib/components/ui/CommandInput.svelte";
  import CommandItem from "#lib/components/ui/CommandItem.svelte";
  import CommandList from "#lib/components/ui/CommandList.svelte";
  import CommandTrigger from "#lib/components/ui/CommandTrigger.svelte";
  import { formatLastPlayed } from "#lib/formatUtils.ts";
  import {
    evaluateQuery,
    getCachedEvaluate,
    getEvaluate,
  } from "#lib/mathQuery.ts";
  import { libraryItemUrl, storeItemUrl } from "#lib/routes.ts";
  import { filterAndRankGames } from "#lib/search.ts";
  import { searchSettings } from "#lib/settingsSearch.ts";
  import { gameComparator } from "#lib/sorting.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { unlockTheme } from "#lib/unlockTheme.ts";
  import { goto } from "$app/navigation";
  import { isDefined } from "#lib/guards.ts";
  import type { CatalogItem } from "#lib/types.ts";
  import { onMount } from "svelte";

  let {
    online,
    currentlyPlaying,
    showButton = true,
  }: {
    online: boolean;
    currentlyPlaying: CatalogItem[];
    showButton?: boolean;
  } = $props();

  let command: Command | undefined;
  let isMac = $state(false);

  onMount(() => {
    isMac = /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
  });

  function handleShortcut(e: KeyboardEvent) {
    if (e.key.toLowerCase() !== "k" || !(isMac ? e.metaKey : e.ctrlKey)) return;
    if (!window.matchMedia("(min-width: 48rem)").matches) return;
    e.preventDefault();
    command?.toggle();
  }

  let searchQuery = $state("");
  let mathResult = $state<string | null>(null);

  $effect(() => {
    const rawQuery = searchQuery;
    const trimmed = rawQuery.trim().toLowerCase();
    if (!trimmed || !isNaN(Number(trimmed))) {
      mathResult = null;
      return;
    }

    const cached = getCachedEvaluate();
    if (cached) {
      mathResult = evaluateQuery(cached, rawQuery);
      return;
    }

    let cancelled = false;
    mathResult = null;
    getEvaluate()
      .then((evaluateFn) => {
        if (!cancelled && evaluateFn && searchQuery === rawQuery) {
          mathResult = evaluateQuery(evaluateFn, rawQuery);
        }
      })
      .catch(() => {
        if (!cancelled) mathResult = null;
      });

    return () => {
      cancelled = true;
    };
  });

  const libraryById = $derived(
    new Map(storage.library.map((item) => [item.id, item])),
  );
  const isRunning = (item: CatalogItem) => Boolean(storage.active[item.id]);

  const currentlyPlayingDataSearch = $derived(currentlyPlaying.slice(0, 3));

  const recentlyPlayed = $derived(
    storage.library
      .filter((item) => !isRunning(item))
      .filter((item) => (storage.playTime[item.id]?.lastPlayed ?? 0) > 0)
      .toSorted(gameComparator("recent", storage.playTime))
      .slice(0, 3),
  );

  const favoritesDataSearch = $derived(
    storage.favorites
      .map((id) => libraryById.get(id))
      .filter(isDefined)
      .filter((item) => !isRunning(item))
      .slice(0, 3),
  );

  const trimmedQuery = $derived(searchQuery.trim().toLowerCase());

  $effect(() => {
    if (trimmedQuery !== "sudo" || storage.hiddenThemes.includes("Phosphor"))
      return;
    command?.toggle();
    searchQuery = "";
    unlockTheme("Phosphor");
  });

  const searchingLibrary = $derived(
    trimmedQuery
      ? filterAndRankGames(storage.library, searchQuery).slice(0, 3)
      : [],
  );

  const searchingStore = $derived.by(() => {
    if (!trimmedQuery) return [];
    const installed = new Set(storage.installed);
    return filterAndRankGames(
      storage.catalog.filter((item) => !installed.has(item.id)),
      searchQuery,
    ).slice(0, 3);
  });

  const searchingSettings = $derived(
    trimmedQuery
      ? searchSettings(searchQuery, 4)
          .filter(
            (entry) =>
              entry.id !== "overlay-shortcut" ||
              storage.settings.overlay === "overlay",
          )
          .slice(0, 3)
      : [],
  );

  let copied = $state(false);
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  function handleCopy() {
    if (!mathResult) return;
    navigator.clipboard.writeText(mathResult);
    copied = true;

    if (timeoutId) clearTimeout(timeoutId);

    timeoutId = setTimeout(() => {
      copied = false;
    }, 2000);
  }
</script>

{#snippet gameIcon(id: string)}
  <img
    {@attach artFallback}
    draggable="false"
    loading="lazy"
    class="shrink-0 size-4 rounded"
    alt=""
    src="/cdn/assets/assets/{id}/icon.webp"
  />
{/snippet}

<svelte:window onkeydown={handleShortcut} />

<Command bind:this={command}>
  {#if showButton}
    <CommandTrigger>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("common.search")}
        class="text-muted outline-none"
      >
        <Search size="16" />
      </Button>
    </CommandTrigger>
  {/if}
  <CommandContent>
    <CommandInput
      bind:value={searchQuery}
      placeholder={online
        ? t("search.placeholder")
        : t("search.placeholderOffline")}
    >
      {#snippet hint()}
        <KenneyKeyboardIcon
          key={isMac ? "MetaLeft" : "ControlLeft"}
          size="size-5"
        />
        <KenneyKeyboardIcon key="KeyK" size="size-5" />
      {/snippet}
    </CommandInput>
    <CommandList>
      {#if trimmedQuery && !mathResult && !searchingLibrary.length && !searchingSettings.length && (!online || !searchingStore.length)}
        <CommandEmpty>
          <Obfuscate text={t("search.noResultsFound")} />
        </CommandEmpty>
      {/if}
      {#if mathResult}
        <CommandGroup heading={t("search.math")}>
          <CommandItem class="justify-between" onselect={handleCopy}>
            <div class="flex items-center gap-2">
              <Calculator class="text-muted shrink-0" size="16" />
              <div>
                <span class="text-muted">
                  {searchQuery.trim() + " = "}
                </span>
                <span>{mathResult}</span>
              </div>
            </div>
            {#if copied}
              <Check class="text-muted" size="16" />
            {:else}
              <Copy class="text-muted" size="16" />
            {/if}
          </CommandItem>
        </CommandGroup>
      {/if}
      {#if !searchQuery}
        {#if currentlyPlayingDataSearch.length}
          <CommandGroup heading={t("search.currentlyPlaying")}>
            {#each currentlyPlayingDataSearch as game (game.id)}
              <CommandItem
                class="justify-between"
                onselect={(e, ctx) => {
                  ctx.close();
                  setTimeout(() => {
                    storage.resumeActive(game.id);
                  }, 200);
                }}
              >
                <div class="flex items-center gap-2">
                  {@render gameIcon(game.id)}
                  <span><Obfuscate text={game.title} /></span>
                </div>
                <Pause class="text-muted" size="14" />
              </CommandItem>
            {/each}
          </CommandGroup>
        {/if}
        {#if recentlyPlayed.length}
          <CommandGroup heading={t("search.recent")}>
            {#each recentlyPlayed as game (game.id)}
              <CommandItem
                class="justify-between"
                onselect={(e, ctx) => {
                  goto(libraryItemUrl(game.id));
                  ctx.close();
                }}
              >
                <div class="flex items-center gap-2">
                  {@render gameIcon(game.id)}
                  <span><Obfuscate text={game.title} /></span>
                </div>
                <span class="text-xs text-muted">
                  <Obfuscate
                    text={formatLastPlayed(
                      storage.playTime[game.id].lastPlayed,
                    )}
                  />
                </span>
              </CommandItem>
            {/each}
          </CommandGroup>
        {/if}
        {#if favoritesDataSearch.length}
          <CommandGroup heading={t("search.favorites")}>
            {#each favoritesDataSearch as game (game.id)}
              <CommandItem
                onselect={(e, ctx) => {
                  goto(libraryItemUrl(game.id));
                  ctx.close();
                }}
              >
                {@render gameIcon(game.id)}
                <span><Obfuscate text={game.title} /></span>
              </CommandItem>
            {/each}
          </CommandGroup>
        {/if}
        {#if !currentlyPlayingDataSearch.length && !recentlyPlayed.length && !favoritesDataSearch.length}
          <CommandEmpty>
            <Obfuscate text={t("search.noRecentActivity")} />
          </CommandEmpty>
        {/if}
      {/if}
      {#if trimmedQuery && searchingLibrary.length > 0}
        <CommandGroup heading={t("common.library")}>
          {#each searchingLibrary as game (game.id)}
            <CommandItem
              class="justify-between"
              onselect={(e, ctx) => {
                goto(libraryItemUrl(game.id));
                ctx.close();
                searchQuery = "";
              }}
            >
              <div class="flex items-center gap-2 min-w-0">
                {@render gameIcon(game.id)}
                <span class="truncate">
                  <Obfuscate text={game.title} />
                </span>
              </div>
              {#if game.developer}
                <span class="text-xs text-muted truncate shrink-0 max-w-36">
                  <Obfuscate text={game.developer} />
                </span>
              {/if}
            </CommandItem>
          {/each}
        </CommandGroup>
      {/if}
      {#if online && trimmedQuery && searchingStore.length > 0}
        <CommandGroup heading={t("common.store")}>
          {#each searchingStore as game (game.id)}
            <CommandItem
              class="justify-between"
              onselect={(e, ctx) => {
                goto(storeItemUrl(game.id));
                ctx.close();
                searchQuery = "";
              }}
            >
              <div class="flex items-center gap-2 min-w-0">
                {@render gameIcon(game.id)}
                <span class="truncate">
                  <Obfuscate text={game.title} />
                </span>
              </div>
              {#if game.developer}
                <span class="text-xs text-muted truncate shrink-0 max-w-36">
                  <Obfuscate text={game.developer} />
                </span>
              {/if}
            </CommandItem>
          {/each}
        </CommandGroup>
      {/if}
      {#if searchingSettings.length > 0}
        <CommandGroup heading={t("common.settings")}>
          {#each searchingSettings as entry (entry.href)}
            <CommandItem
              class="justify-between"
              onselect={(e, ctx) => {
                goto(entry.href);
                ctx.close();
                searchQuery = "";
              }}
            >
              <div class="flex items-center gap-2 min-w-0">
                <Settings size="16" class="text-muted shrink-0" />
                <span class="truncate">
                  {#if entry.obfuscate}
                    <Obfuscate text={entry.title} />
                  {:else}
                    {entry.title}
                  {/if}
                </span>
              </div>
              <span class="flex items-center gap-1 text-xs text-muted shrink-0">
                {entry.page}
                <ChevronRight size="12" />
                {entry.section}
              </span>
            </CommandItem>
          {/each}
        </CommandGroup>
      {/if}
    </CommandList>
    <CommandFooter>
      <span class="flex items-center gap-1">
        <KenneyKeyboardIcon key="ArrowUp" size="size-4" />
        <KenneyKeyboardIcon key="ArrowDown" size="size-4" />
        <Obfuscate text={t("search.navigate")} />
      </span>
      <span class="flex items-center gap-1">
        <KenneyKeyboardIcon key="Enter" size="size-4" />
        <Obfuscate text={t("common.open")} />
      </span>
      <span class="flex items-center gap-1 ml-auto">
        <KenneyKeyboardIcon key="Escape" size="size-4" />
        <Obfuscate text={t("common.close")} />
      </span>
    </CommandFooter>
  </CommandContent>
</Command>
