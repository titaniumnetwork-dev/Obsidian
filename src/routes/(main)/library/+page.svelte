<script>
  import Cards from "#lib/components/Cards.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    ArrowDownUp,
    Check,
    ChevronDown,
    Dice5,
    Ghost,
    Search,
    SearchX,
    Store,
    Tag,
    X,
  } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { libraryItemUrl } from "#lib/routes.js";
  import { compareAlphabetical, filterAndRankGames } from "#lib/search.js";
  import { storage } from "#lib/storage.svelte.js";
  import { getTagId, resolveTag } from "#lib/tags.js";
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

  function compareLibraryItems(a, b) {
    if (storage.settings.sortBy === "alphabetical") {
      return compareAlphabetical(a, b);
    } else if (storage.settings.sortBy === "alphabetical_reverse") {
      return (b.title || "").localeCompare(a.title || "");
    } else if (storage.settings.sortBy === "recent") {
      const lastPlayedA = Number(storage.playTime[a.id]?.lastPlayed) || 0;
      const lastPlayedB = Number(storage.playTime[b.id]?.lastPlayed) || 0;
      return lastPlayedB - lastPlayedA || compareAlphabetical(a, b);
    } else if (storage.settings.sortBy === "most_played") {
      const playTimeA = Number(storage.playTime[a.id]?.playTime) || 0;
      const playTimeB = Number(storage.playTime[b.id]?.playTime) || 0;
      return playTimeB - playTimeA || compareAlphabetical(a, b);
    }

    return 0;
  }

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

  function pickRandom(e) {
    if (sortedLibrary.length === 0) return;

    e.target.children[0].classList.add("animate-shake");
    setTimeout(() => {
      e.target.children[0].classList.remove("animate-shake");
      goto(
        libraryItemUrl(
          sortedLibrary[Math.floor(Math.random() * sortedLibrary.length)].id,
        ),
      );
    }, 300);
  }

  let sortNode;
  let categoryNode;
  let tagsNode;

  function handleClickOutside(event) {
    if (sortNode && !sortNode.contains(event.target)) {
      sortNode.removeAttribute("open");
    }
    if (categoryNode && !categoryNode.contains(event.target)) {
      categoryNode.removeAttribute("open");
    }
    if (tagsNode && !tagsNode.contains(event.target)) {
      tagsNode.removeAttribute("open");
    }
  }
</script>

<Head title="Library" />

<svelte:window onclick={handleClickOutside} />

<div
  class="flex flex-col lg:flex-row lg:items-center gap-2 p-4 lg:justify-between bg-background sticky top-0 z-10"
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
        placeholder="Search"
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
    <details
      class="relative bg-input/30 rounded-lg border border-input h-9 shrink-0"
      bind:this={tagsNode}
    >
      <summary
        class="flex gap-1.5 cursor-pointer text-sm justify-between items-center h-full select-none px-2"
      >
        {#if tagFilter.length === 0}
          <Tag size="16" />
          <span class="hidden sm:inline"><Obfuscate text="Select Tags" /></span>
          <ChevronDown size="16" />
        {:else if allTagsSelected}
          <Tag size="16" />
        {:else}
          <Tag size="16" />
          <span class="max-w-20 sm:max-w-none truncate">
            <Obfuscate
              text={tagFilter.length > 1
                ? tagFilter.length + " Tags"
                : tagFilter[0]}
            />
          </span>
          <ChevronDown size="16" />
        {/if}
      </summary>
      <div
        class="absolute right-0 lg:left-0 lg:right-auto min-w-[calc(100%+2px)] w-max max-w-[calc(100vw-2rem)] mt-2.5 bg-card rounded-lg max-h-60 overflow-y-auto border border-input z-10 flex flex-col p-1"
      >
        <label
          class="rounded-md flex items-center px-2 py-1.5 gap-1.5 cursor-pointer hover:bg-secondary text-sm transition-colors"
        >
          <div class="relative flex items-center justify-center">
            <input
              type="checkbox"
              class="peer w-4 h-4 cursor-pointer appearance-none border border-border checked:bg-primary rounded"
              checked={allTagsSelected}
              onchange={(e) => (
                (tagFilter = e.target.checked ? [...storage.tags] : []),
                removeURLParam("tags")
              )}
            />
            <Check
              class="absolute hidden peer-checked:block text-primary-foreground"
              size="14"
            />
          </div>
          <p class="select-none"><Obfuscate text="All Tags" /></p>
        </label>
        {#each storage.tags as tag}
          {@const tid = getTagId(tag)}
          <label
            class="rounded-md flex items-center px-2 py-1.5 gap-1.5 cursor-pointer hover:bg-secondary text-sm transition-colors"
          >
            <div class="relative flex items-center justify-center">
              <input
                type="checkbox"
                class="peer w-4 h-4 cursor-pointer appearance-none border border-border checked:bg-primary rounded"
                value={tid}
                checked={tagFilter.includes(tag)}
                onchange={(e) => {
                  const isChecked = e.target.checked;
                  const resolved = resolveTag(e.target.value);

                  const newTags = isChecked
                    ? [...tagFilter, resolved]
                    : tagFilter.filter((t) => t !== resolved);

                  tagFilter = newTags;
                  setURLParam("tags", JSON.stringify(newTags.map(getTagId)));
                }}
              />
              <Check
                class="absolute hidden peer-checked:block text-primary-foreground"
                size="14"
              />
            </div>
            <p class="select-none"><Obfuscate text={tag} /></p>
          </label>
        {/each}
      </div>
    </details>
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
      class="bg-card flex items-center p-1 h-9 rounded-lg text-sm border border-input gap-1 overflow-x-auto scrollbar-none min-w-0"
    >
      <button
        onclick={() => selectCategoryTab("all", null)}
        data-active={sortCategory === "all"}
        class="h-full flex items-center shrink-0 data-[active=true]:bg-secondary transition-colors rounded-md px-2 cursor-pointer"
      >
        <Obfuscate text="All" />
      </button>
      <button
        onclick={() => selectCategoryTab("HTML", "0")}
        data-active={sortCategory === "HTML"}
        class="h-full flex items-center shrink-0 data-[active=true]:bg-secondary transition-colors rounded-md px-2 cursor-pointer"
      >
        <Obfuscate text="HTML" />
      </button>
      <button
        onclick={() => selectCategoryTab("Flash", "1")}
        data-active={sortCategory === "Flash"}
        class="h-full flex items-center shrink-0 data-[active=true]:bg-secondary transition-colors rounded-md px-2 cursor-pointer"
      >
        <Obfuscate text="Flash" />
      </button>
      <button
        onclick={() => selectCategoryTab("Emulation", "2")}
        data-active={sortCategory === "Emulation"}
        class="h-full flex items-center shrink-0 data-[active=true]:bg-secondary transition-colors rounded-md px-2 cursor-pointer"
      >
        <Obfuscate text="Emulation" />
      </button>
    </div>
    <details
      class="relative bg-input/30 rounded-lg border border-input h-9 shrink-0"
      bind:this={sortNode}
    >
      <summary
        class="flex gap-1.5 cursor-pointer text-sm justify-between items-center h-full select-none px-2"
      >
        <ArrowDownUp size="16" class="shrink-0" />
        <span class="hidden sm:inline"><Obfuscate text="Sort: " /></span>
        <span class="truncate max-w-24 sm:max-w-none">
          <Obfuscate
            text={storage.settings.sortBy === "alphabetical"
              ? "Name"
              : storage.settings.sortBy === "alphabetical_reverse"
                ? "Name (Z-A)"
                : storage.settings.sortBy === "recent"
                  ? "Recently Played"
                  : storage.settings.sortBy === "most_played"
                    ? "Most Played"
                    : ""}
          />
        </span>
        <ChevronDown size="16" class="shrink-0" />
      </summary>
      <div
        class="absolute right-0 min-w-[calc(100%+2px)] w-max mt-2.5 bg-card rounded-lg max-h-60 overflow-y-auto border border-input z-10 flex flex-col p-1"
      >
        <button
          class="rounded-md flex items-center px-2 py-1.5 gap-2 cursor-pointer hover:bg-secondary text-sm transition-colors justify-between"
          onclick={(e) => {
            storage.updateSetting("sortBy", "alphabetical");
            e.currentTarget.closest("details").removeAttribute("open");
          }}
        >
          <span><Obfuscate text="Name" /></span>
          {#if storage.settings.sortBy === "alphabetical"}
            <Check size="16" />
          {/if}
        </button>
        <button
          class="rounded-md flex items-center px-2 py-1.5 gap-2 cursor-pointer hover:bg-secondary text-sm transition-colors justify-between"
          onclick={(e) => {
            storage.updateSetting("sortBy", "alphabetical_reverse");
            e.currentTarget.closest("details").removeAttribute("open");
          }}
        >
          <span><Obfuscate text="Name (Z-A)" /></span>
          {#if storage.settings.sortBy === "alphabetical_reverse"}
            <Check size="16" />
          {/if}
        </button>
        <button
          class="rounded-md flex items-center px-2 py-1.5 gap-2 cursor-pointer hover:bg-secondary text-sm transition-colors justify-between"
          onclick={(e) => {
            storage.updateSetting("sortBy", "recent");
            e.currentTarget.closest("details").removeAttribute("open");
          }}
        >
          <span><Obfuscate text="Recently Played" /></span>
          {#if storage.settings.sortBy === "recent"}
            <Check size="16" />
          {/if}
        </button>
        <button
          class="rounded-md flex items-center px-2 py-1.5 gap-2 cursor-pointer hover:bg-secondary text-sm transition-colors justify-between"
          onclick={(e) => {
            storage.updateSetting("sortBy", "most_played");
            e.currentTarget.closest("details").removeAttribute("open");
          }}
        >
          <span><Obfuscate text="Most Played" /></span>
          {#if storage.settings.sortBy === "most_played"}
            <Check size="16" />
          {/if}
        </button>
      </div>
    </details>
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
<Cards data={sortedLibrary} />
{#if storage.library.length > 0 && sortedLibrary.length === 0}
  <div
    class="flex flex-col gap-4 h-full w-full justify-center items-center px-4 py-8"
  >
    <div class="flex flex-col gap-2 max-w-sm items-center">
      <SearchX class="mb-2" size="32" />
      <p class="text-base font-medium text-center">
        <Obfuscate text="No results found" />
      </p>
      <p class="text-muted text-sm text-center text-balance">
        <Obfuscate
          text="Try checking for typos or adjusting your search terms. Can't find what you're looking for?"
        />
      </p>
    </div>
    <Button href={"/store?search=" + encodeURIComponent(searchQuery)}>
      <Store size="16" />
      <span><Obfuscate text="Search the Store" /></span>
    </Button>
  </div>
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
