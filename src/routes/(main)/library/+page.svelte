<script>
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
  } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import Checkbox from "#lib/components/ui/Checkbox.svelte";
  import Dropdown from "#lib/components/ui/Dropdown.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { libraryItemUrl } from "#lib/routes.js";
  import { filterAndRankGames } from "#lib/search.js";
  import { gameComparator } from "#lib/sorting.js";
  import { storage } from "#lib/storage.svelte.js";
  import { getTagId, resolveTag } from "#lib/tags.js";
  import { revealNextAtTop } from "#lib/sidebarReveal.js";
  import { removeURLParam, setURLParam } from "#lib/utils.js";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  let { data } = $props();

  const TAB_TO_CATEGORY = { "0": "HTML", "1": "Flash", "2": "Emulation" };
  let searchQuery = $state(page.data.search || "");
  let sortCategory = $state("all");
  let tagFilter = $state(storage.tags);

  if (page.data.tab && TAB_TO_CATEGORY[page.data.tab]) {
    sortCategory = TAB_TO_CATEGORY[page.data.tab];
  } else if (page.data.category) {
    if (["all", "Flash", "HTML", "Emulation"].includes(page.data.category)) {
      sortCategory = page.data.category;
    }
  }

  function selectCategoryTab(category, tabCode) {
    sortCategory = category;
    const url = new URL(page.url.href);
    url.searchParams.delete("category");
    if (tabCode !== null) {
      url.searchParams.set("tab", tabCode);
    } else {
      url.searchParams.delete("tab");
    }
    goto(url, { replaceState: true, keepFocus: true, noScroll: true });
  }

  if (page.data.tags) {
    try {
      let tagData = JSON.parse(page.data.tags);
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

  function pickRandom(e) {
    if (sortedLibrary.length === 0) return;

    e.target.children[0].classList.add("animate-shake");
    setTimeout(() => {
      e.target.children[0].classList.remove("animate-shake");
      revealNextAtTop();
      goto(
        libraryItemUrl(
          sortedLibrary[Math.floor(Math.random() * sortedLibrary.length)].id,
        ),
      );
    }, 300);
  }

  const categoryTabs = [
    { value: "all", param: null, label: "All" },
    { value: "HTML", param: "0", label: "HTML" },
    { value: "Flash", param: "1", label: "Flash" },
    { value: "Emulation", param: "2", label: "Emulation" },
  ];
</script>

<Head title="Library" />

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
          e.target.value
            ? setURLParam("search", e.target.value)
            : removeURLParam("search")}
        bind:value={searchQuery}
        placeholder="Search library"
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
          <span class="hidden sm:inline"><Obfuscate text="Select Tags" /></span>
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
            tagFilter = e.target.checked ? [...storage.tags] : [];
            removeURLParam("tags");
          }}
        >
          <Obfuscate text="All Tags" />
        </Checkbox>
        {#each storage.tags as tag (tag)}
          <Checkbox
            checked={tagFilter.includes(tag)}
            onchange={(e) => {
              tagFilter = e.target.checked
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
        aria-label="Random"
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
        <p class="font-medium"><Obfuscate text="Library Mode" /></p>
        <p class="text-sm text-muted">
          <Obfuscate
            text="Hide the home page and jump straight into your games! Turn off anytime in settings."
          />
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
          <span><Obfuscate text="Enable" /></span>
        </Button>
        <Button
          variant="outline"
          class="bg-secondary flex-1 sm:flex-initial justify-center"
          onclick={() => storage.setLibraryModeDismissed(true)}
        >
          <span><Obfuscate text="Dismiss" /></span>
        </Button>
      </div>
    </Card>
  {/if}
{/if}
{#if favoriteItems.length}
  <div class="mx-4 mb-4 py-4 rounded-xl border border-border bg-card">
    <Cards data={favoriteItems} title="Favorites" />
  </div>
{/if}
<div class={favoriteItems.length ? "px-[calc(1rem+1px)]" : ""}>
  <Cards data={otherItems} />
</div>
{#if storage.library.length > 0 && sortedLibrary.length === 0}
  <NoResults
    description="Try checking for typos or adjusting your search terms. Can't find what you're looking for?"
  >
    {#snippet action()}
      <Button href={"/store?search=" + encodeURIComponent(searchQuery)}>
        <Store size="16" />
        <span><Obfuscate text="Search the Store" /></span>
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
        <Obfuscate text="Nothing in your library" />
      </p>
      <p class="text-muted text-sm text-center text-balance">
        <Obfuscate
          text="It looks a little quiet here. Browse the store to discover your next favorite game and start building your collection."
        />
      </p>
    </div>
    <Button href="/store">
      <Store size="16" />
      <span><Obfuscate text="Browse Store" /></span>
    </Button>
  </div>
{/if}
