<script>
  import Ruffle from "#lib/assets/emulation/Ruffle.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    ChevronDown,
    Gamepad,
    Search,
    Store,
    Tag,
    X,
  } from "#lib/components/icons";
  import Offline from "#lib/components/Offline.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { tags } from "#lib/tags.js";
  import { removeURLParam, setURLParam } from "#lib/utils.js";
  import { page } from "$app/state";
  import { onMount, setContext } from "svelte";

  let { data, children } = $props();

  let tagsMenu = $state();
  let isTagsOpen = $state(false);

  let searchQuery = $state(page.data.search || "");

  setContext("searchQuery", () => searchQuery);

  let online = $state(true);

  onMount(() => {
    online = navigator.onLine;
  });
</script>

<Head title="Store" />

<svelte:window bind:online />

{#if online}
  <div
    class="flex flex-col lg:flex-row lg:items-center gap-2 p-4 bg-background sticky top-0 z-10"
  >
    <InputGroup class="w-full lg:w-96 lg:shrink-0">
      <InputGroupAddon>
        <Search size="16" class="text-muted" />
      </InputGroupAddon>
      <InputGroupInput
        oninput={(e) =>
          e.target.value
            ? setURLParam("search", e.target.value)
            : removeURLParam("search")}
        bind:value={searchQuery}
        placeholder="Search store"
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
        data-active={page.url.pathname === "/store"}
        class="shrink-0 data-[active=true]:bg-secondary"
      >
        <Store size="16" active={page.url.pathname === "/store"} />
        <span>Store</span>
      </Button>
      <Button
        variant="outline"
        href="/store/flash"
        data-active={page.url.pathname === "/store/flash"}
        class="shrink-0 data-[active=true]:bg-secondary"
      >
        <Ruffle class="size-4" />
        <span>Flash</span>
      </Button>
      <Button
        variant="outline"
        href="/store/retro"
        data-active={page.url.pathname === "/store/retro"}
        class="shrink-0 data-[active=true]:bg-secondary"
      >
        <Gamepad size="16" active={page.url.pathname === "/store/retro"} />
        <span>Retro</span>
      </Button>
      <Button
        variant="outline"
        popovertarget="tags"
        data-active={isTagsOpen || page.url.pathname.startsWith("/store/tag/")}
        class="[anchor-name:--tags-button] shrink-0 data-[active=true]:bg-secondary"
      >
        <Tag
          size="16"
          active={isTagsOpen || page.url.pathname.startsWith("/store/tag/")}
        />
        <span>Tags</span>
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
          <a
            onclick={(e) => {
              tagsMenu.hidePopover();
            }}
            href={"/store/tag/" + tag}
            data-active={decodeURIComponent(page.url.pathname) ===
              "/store/tag/" + tag}
            class="rounded-md flex items-center px-2 py-1.5 gap-2 cursor-pointer hover:bg-secondary data-[active=true]:bg-secondary text-sm transition-colors justify-between"
          >
            {tag}
          </a>
        {/each}
      </div>
    </div>
  </div>
  {@render children()}
{:else}
  <Offline />
{/if}
