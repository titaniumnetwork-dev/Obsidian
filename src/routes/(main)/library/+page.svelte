<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    ChevronDown,
    Dice5,
    Ghost,
    Search,
    Store,
    Tag,
    X,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import Checkbox from "#lib/components/ui/Checkbox.svelte";
  import Dropdown from "#lib/components/ui/Dropdown.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { libraryItemUrl } from "#lib/routes.ts";
  import { filterAndRankGames } from "#lib/search.ts";
  import { gameComparator } from "#lib/sorting.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { getTagId, resolveTag } from "#lib/tags.ts";
  import { revealNextAtTop } from "#lib/sidebarReveal.ts";
  import { removeURLParam, setURLParam } from "#lib/utils.ts";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { untrack } from "svelte";
  import type { GameType } from "#lib/types.ts";

  let { data } = $props();

  const initial = untrack(() => data);

  const TAB_TO_CATEGORY: Record<string, GameType> = {
    "0": "HTML",
    "1": "Flash",
    "2": "Emulation",
  };
  let searchQuery = $state(initial.search || "");
  let sortCategory = $state<GameType | "all">("all");
  let tagFilter = $state(storage.tags);

  if (initial.tab && TAB_TO_CATEGORY[initial.tab]) {
    sortCategory = TAB_TO_CATEGORY[initial.tab];
  } else if (initial.category) {
    const category = initial.category as GameType | "all";
    if ((["all", "Flash", "HTML", "Emulation"] as const).includes(category)) {
      sortCategory = category;
    }
  }

  function selectCategoryTab(
    category: GameType | "all",
    tabCode: string | null,
  ) {
    sortCategory = category;
    const url = new URL(page.url.href);
    url.searchParams.delete("category");
    if (tabCode !== null) {
      url.searchParams.set("tab", tabCode);
    } else {
      url.searchParams.delete("tab");
    }
    goto(url, { replace: true, reset: false });
  }

  if (initial.tags) {
    try {
      let tagData = JSON.parse(initial.tags);
      if (Array.isArray(tagData)) {
        tagData = tagData
          .map((tag) => resolveTag(tag))
          .filter((tag) => storage.tags.includes(tag));
        if (tagData.length) {
          tagFilter = tagData;
        }
      }
    } catch {}
  }

  let allTagsSelected = $derived(tagFilter.length === storage.tags.length);

  const compareLibraryItems = $derived(
    gameComparator(storage.settings.sortBy, storage.playTime),
  );

  let sortedLibrary = $derived(
    filterAndRankGames(
      storage.library.filter((item) => {
        if (sortCategory !== "all" && item.type !== sortCategory) return false;
        if (
          !allTagsSelected &&
          !item.tags.some((tag) => tagFilter.includes(tag))
        )
          return false;
        return true;
      }),
      searchQuery,
      compareLibraryItems,
    ),
  );

  const favoritesFirst = $derived(storage.settings.libraryFavoritesFirst);
  const favoriteItems = $derived(
    favoritesFirst
      ? sortedLibrary.filter((item) => storage.favorites.includes(item.id))
      : [],
  );
  const otherItems = $derived(
    favoriteItems.length
      ? sortedLibrary.filter((item) => !storage.favorites.includes(item.id))
      : sortedLibrary,
  );

  function pickRandom(e: MouseEvent & { currentTarget: HTMLElement }) {
    if (sortedLibrary.length === 0) return;

    const icon = e.currentTarget.children[0];
    icon.classList.add("animate-shake");
    setTimeout(() => {
      icon.classList.remove("animate-shake");
      revealNextAtTop();
      goto(
        libraryItemUrl(
          sortedLibrary[Math.floor(Math.random() * sortedLibrary.length)].id,
        ),
      );
    }, 300);
  }

  const categoryTabs: {
    value: GameType | "all";
    param: string | null;
    label: string;
  }[] = $derived([
    { value: "all", param: null, label: t("library.all") },
    { value: "HTML", param: "0", label: "HTML" },
    { value: "Flash", param: "1", label: t("common.flash") },
    { value: "Emulation", param: "2", label: t("common.emulation") },
  ]);
</script>

<Head title={t("common.library")} />

<div
  class="flex flex-col lg:flex-row lg:items-center gap-2 p-4 lg:justify-between bg-background sticky top-0 z-10 max-md:-mt-safe-top max-md:pt-[calc(1rem+var(--spacing-safe-top))] max-md:-top-safe-top"
>
  <div class="flex items-center gap-2 w-full lg:w-auto">
    <InputGroup class="flex-1 min-w-0 lg:flex-none lg:w-96">
      <InputGroupAddon>
        <Search size="16" class="text-muted" />
      </InputGroupAddon>
      <InputGroupInput
        oninput={(e) =>
          e.currentTarget.value
            ? setURLParam("search", e.currentTarget.value)
            : removeURLParam("search")}
        bind:value={searchQuery}
        placeholder={t("library.searchLibrary")}
      />
      {#if searchQuery.length > 0}
        <InputGroupAddon>
          <button
            class="cursor-pointer text-muted"
            onclick={() => ((searchQuery = ""), removeURLParam("search"))}
          >
            <X size="16" />
          </button>
        </InputGroupAddon>
      {/if}
    </InputGroup>
    <Dropdown align="end" class="lg:[&>div]:left-0 lg:[&>div]:right-auto">
      {#snippet trigger()}
        <Tag size="16" class="shrink-0" />
        {#if tagFilter.length === 0}
          <span class="hidden sm:inline">
            <Obfuscate text={t("library.selectTags")} />
          </span>
        {:else if !allTagsSelected}
          <span class="max-w-20 sm:max-w-none truncate">
            <Obfuscate
              text={tagFilter.length > 1
                ? tagFilter.length + " Tags"
                : tagFilter[0]}
            />
          </span>
        {/if}
        {#if !allTagsSelected}
          <ChevronDown
            size="16"
            class="shrink-0 text-muted {tagFilter.length === 0
              ? 'hidden sm:block'
              : ''}"
          />
        {/if}
      {/snippet}
      {#snippet children()}
        <Checkbox
          checked={allTagsSelected}
          onchange={(e) => {
            tagFilter = e.currentTarget.checked ? [...storage.tags] : [];
            removeURLParam("tags");
          }}
        >
          <Obfuscate text={t("library.allTags")} />
        </Checkbox>
        {#each storage.tags as tag (tag)}
          <Checkbox
            checked={tagFilter.includes(tag)}
            onchange={(e) => {
              tagFilter = e.currentTarget.checked
                ? [...tagFilter, tag]
                : tagFilter.filter((t) => t !== tag);
              setURLParam("tags", JSON.stringify(tagFilter.map(getTagId)));
            }}
          >
            <Obfuscate text={tag} />
          </Checkbox>
        {/each}
      {/snippet}
    </Dropdown>
    {#if sortedLibrary.length > 0}
      <Button
        variant="outline"
        size="icon"
        onclick={(e) => pickRandom(e)}
        aria-label={t("library.random")}
        class="shrink-0"
      >
        <Dice5 class="pointer-events-none" size="16" />
      </Button>
    {/if}
  </div>
  <div class="flex items-center justify-between gap-2 w-full lg:w-auto">
    <div
      role="group"
      class="flex items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-none min-w-0"
    >
      {#each categoryTabs as tab (tab.value)}
        <Button
          variant="outline"
          aria-pressed={sortCategory === tab.value}
          onclick={() => selectCategoryTab(tab.value, tab.param)}
          class="shrink-0 max-sm:px-2"
        >
          <Obfuscate text={tab.label} />
        </Button>
      {/each}
    </div>
    <SortMenu
      compact
      value={storage.settings.sortBy}
      onchange={(value) => storage.updateSetting("sortBy", value)}
    />
  </div>
</div>
{#if sortedLibrary.length > 0}
  {#if !storage.libraryModeDismissed}
    <Card class="flex-col sm:flex-row sm:items-center mx-4 mb-4" size="sm">
      <div class="flex flex-col gap-1 min-w-0">
        <p class="font-medium"><Obfuscate text={t("library.libraryMode")} /></p>
        <p class="text-sm text-muted">
          <Obfuscate text={t("library.hideTheHomePageAnd")} />
        </p>
      </div>
      <div class="flex gap-2 w-full sm:w-auto sm:ml-auto shrink-0">
        <Button
          class="flex-1 sm:flex-initial justify-center"
          onclick={() => {
            (storage.updateSetting("libraryMode", true),
              storage.setLibraryModeDismissed(true));
          }}
        >
          <span><Obfuscate text={t("common.enable")} /></span>
        </Button>
        <Button
          variant="outline"
          class="bg-secondary flex-1 sm:flex-initial justify-center"
          onclick={() => storage.setLibraryModeDismissed(true)}
        >
          <span><Obfuscate text={t("common.dismiss")} /></span>
        </Button>
      </div>
    </Card>
  {/if}
{/if}
{#if favoriteItems.length}
  <div class="mx-4 mb-4 py-4 rounded-xl border border-border bg-card">
    <Cards data={favoriteItems} title={t("library.favorites")} />
  </div>
{/if}
<div class={favoriteItems.length ? "px-[calc(1rem+1px)]" : ""}>
  <Cards data={otherItems} />
</div>
{#if storage.library.length > 0 && sortedLibrary.length === 0}
  <NoResults description={t("library.tryCheckingForTyposOr")}>
    {#snippet action()}
      <Button href={"/store?search=" + encodeURIComponent(searchQuery)}>
        <Store size="16" />
        <span><Obfuscate text={t("library.searchTheStore")} /></span>
      </Button>
    {/snippet}
  </NoResults>
{/if}
{#if storage.library.length === 0}
  <div
    class="flex flex-col gap-4 h-full w-full justify-center items-center px-4 py-8"
  >
    <div class="flex flex-col gap-2 max-w-sm items-center">
      <Ghost class="mb-2" size="32" />
      <p class="text-base font-medium text-center">
        <Obfuscate text={t("library.nothingInYourLibrary")} />
      </p>
      <p class="text-muted text-sm text-center text-balance">
        <Obfuscate text={t("library.itLooksALittleQuiet")} />
      </p>
    </div>
    <Button href="/store">
      <Store size="16" />
      <span><Obfuscate text={t("library.browseStore")} /></span>
    </Button>
  </div>
{/if}
