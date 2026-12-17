<script lang="ts">
  import MenuItem from "#lib/components/ui/MenuItem.svelte";
  import Ruffle from "#lib/assets/emulation/ruffle.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    ChevronDown,
    Gamepad,
    Layers,
    Search,
    Store,
    Tag,
    X,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { ROUTES, canonicalPath, tagUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { getTagId, tags } from "#lib/tags.ts";
  import { removeURLParam, setURLParam } from "#lib/utils.ts";
  import { page } from "$app/state";
  import { setStoreSearch } from "#lib/storeSearch.ts";
  import { onMount } from "svelte";

  let { data, children } = $props();

  let tagsMenu = $state<HTMLElement>();
  let isTagsOpen = $state(false);

  let searchQuery = $state(page.data.search || "");
  const currentPath = $derived(canonicalPath(page.url.pathname));
  const currentTag = $derived(
    tags.find(
      (tag) =>
        decodeURIComponent(currentPath) === "/store/tag/" + tag ||
        currentPath === "/store/tag/" + getTagId(tag),
    ) ?? null,
  );

  const searchPlaceholder = $derived.by(() => {
    if (currentTag) return `Search ${currentTag}`;
    if (currentPath === "/store/flash") return "Search Flash";
    if (currentPath === "/store/retro") return "Search retro";
    if (currentPath === "/store/collections") return "Search collections";
    if (currentPath.startsWith("/store/collection/")) {
      const title = storage.collections[page.data.collection]?.title;
      return title ? `Search ${title}` : "Search collection";
    }
    return "Search store";
  });

  setStoreSearch(() => searchQuery);

  let online = $state(true);

  onMount(() => {
    online = navigator.onLine;
  });
</script>

<Head title="Store" />

<svelte:window bind:online />

{#if online}
  <div
    class="flex flex-col lg:flex-row lg:items-center gap-2 p-4 bg-background sticky top-0 z-10 max-md:-mt-safe-top max-md:pt-[calc(1rem+var(--spacing-safe-top))] max-md:-top-safe-top"
  >
    <InputGroup class="w-full lg:w-96 lg:shrink-0">
      <InputGroupAddon>
        <Search size="16" class="text-muted" />
      </InputGroupAddon>
      <InputGroupInput
        oninput={(e) =>
          e.currentTarget.value
            ? setURLParam("search", e.currentTarget.value)
            : removeURLParam("search")}
        bind:value={searchQuery}
        placeholder={searchPlaceholder}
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
    <div
      class="flex items-center gap-2 overflow-x-auto overflow-y-hidden scrollbar-none min-w-0"
    >
      <Button
        variant="outline"
        href="/store"
        aria-current={currentPath === "/store" ? "page" : undefined}
        class="shrink-0"
      >
        <Store size="16" active={currentPath === "/store"} />
        <span><Obfuscate text="Store" /></span>
      </Button>
      <Button
        variant="outline"
        href={ROUTES.storeFlash}
        aria-current={currentPath === "/store/flash" ? "page" : undefined}
        class="shrink-0"
      >
        <Ruffle class="size-4" />
        <span><Obfuscate text="Flash" /></span>
      </Button>
      <Button
        variant="outline"
        href={ROUTES.storeRetro}
        aria-current={currentPath === "/store/retro" ? "page" : undefined}
        class="shrink-0"
      >
        <Gamepad size="16" active={currentPath === "/store/retro"} />
        <span><Obfuscate text="Retro" /></span>
      </Button>
      <Button
        variant="outline"
        href="/store/collections"
        aria-current={currentPath.startsWith("/store/collection")
          ? "page"
          : undefined}
        class="shrink-0"
      >
        <Layers
          size="16"
          active={currentPath.startsWith("/store/collection")}
        />
        <span><Obfuscate text="Collections" /></span>
      </Button>
      <Button
        variant="outline"
        popovertarget="tags"
        data-active={isTagsOpen}
        data-selected={Boolean(currentTag)}
        class="[anchor-name:--tags-button] shrink-0"
      >
        <Tag size="16" active={isTagsOpen || Boolean(currentTag)} />
        <span><Obfuscate text={currentTag ?? "Tags"} /></span>
        <ChevronDown size="16" />
      </Button>
      <div
        popover="auto"
        id="tags"
        bind:this={tagsMenu}
        ontoggle={(e) => (isTagsOpen = e.newState === "open")}
        class="[&:popover-open]:grid grid-cols-2 sm:grid-cols-3 bg-card rounded-lg text-foreground [position-anchor:--tags-button]
                [position-area:bottom_span-left] sm:[position-area:bottom] border border-input p-1 mt-2.5 gap-1 sm:gap-2 w-[calc(100vw-2rem)] sm:w-auto max-w-130 max-h-96 sm:max-h-130 overflow-y-auto"
      >
        {#each tags as tag}
          <MenuItem
            onclick={() => tagsMenu?.hidePopover()}
            href={tagUrl(tag)}
            data-active={tag === currentTag}
          >
            <Obfuscate text={tag} />
          </MenuItem>
        {/each}
      </div>
    </div>
  </div>
  {@render children()}
{:else}
  <Offline />
{/if}
