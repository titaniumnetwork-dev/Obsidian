<script lang="ts">
  import Pill from "#lib/components/ui/Pill.svelte";
  import { artFallback } from "#lib/art.ts";
  import {
    Check,
    Pause,
    Play,
    Plus,
    Star,
    Trash,
    X,
  } from "#lib/components/icons/index.ts";
  import { libraryItemUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { goto } from "$app/navigation";
  import Obfuscate from "./Obfuscate.svelte";
  import ConfirmDialog from "./ui/ConfirmDialog.svelte";
  import ContextMenu from "./ui/ContextMenu.svelte";
  import ContextMenuContent from "./ui/ContextMenuContent.svelte";
  import ContextMenuItem from "./ui/ContextMenuItem.svelte";
  import ContextMenuTrigger from "./ui/ContextMenuTrigger.svelte";

  import type { CatalogItem } from "#lib/types.ts";

  let {
    data,
    buttons,
    link,
    newBadge = false,
  }: {
    data: CatalogItem;
    buttons?: "default" | "store";
    link: string;
    newBadge?: boolean;
  } = $props();

  let storeLink = $derived(
    (link === "/library/"
      ? link
      : storage.installed.includes(data.id)
        ? "/library/"
        : link) + data.id,
  );
</script>

<div
  data-cards-style={storage.settings.cards}
  class="group/card w-full data-[cards-style=default]:aspect-2/3 data-[cards-style=compact]:aspect-square bg-cover bg-center flex flex-col relative data-[cards-style=showcase]:bg-card
         data-[cards-style=showcase]:border
         data-[cards-style=showcase]:border-border
         data-[cards-style=showcase]:rounded-xl data-[cards-style=showcase]:p-2.5"
>
  {#if storage.settings.cards === "showcase" || newBadge === true}
    <div
      class="absolute top-3 inset-x-3 group-data-[cards-style=showcase]/card:top-4 group-data-[cards-style=showcase]/card:inset-x-4 pointer-events-none flex items-center justify-between gap-1 z-1"
    >
      {#if storage.settings.cards === "showcase"}
        <Pill size="sm">
          <span class="truncate"><Obfuscate text={data.tags[0]} /></span>
        </Pill>
      {:else}
        <span></span>
      {/if}
      {#if newBadge === true}
        <Pill size="sm" class="shrink-0">
          <Obfuscate text="New" />
        </Pill>
      {/if}
    </div>
  {/if}
  <ContextMenu>
    <ContextMenuTrigger>
      <a
        class="block h-full w-full rounded-lg group-data-[cards-style=showcase]/card:rounded-md border border-border overflow-hidden"
        href={storeLink}
      >
        <img
          {@attach artFallback}
          draggable="false"
          loading="lazy"
          alt=""
          class="w-full h-full object-cover group-data-[cards-style=default]/card:object-center group-data-[cards-style=compact]/card:object-top cover-hover cursor-pointer bg-secondary"
          src={"/cdn/assets/assets/" + data.id + "/cover.webp"}
        />
      </a>
    </ContextMenuTrigger>
    <ContextMenuContent>
      {#if buttons === "store"}
        {#if storage.installed.includes(data.id)}
          <ContextMenuItem onclick={() => goto(libraryItemUrl(data.id))}>
            <Check size="16" />
            <span><Obfuscate text="View in Library" /></span>
          </ContextMenuItem>
          <ConfirmDialog
            title="Remove from Library?"
            description="This will permanently remove this game. All data and stats will be deleted."
            confirmLabel="Remove"
            onconfirm={() => storage.uninstall(data.id)}
          >
            {#snippet trigger()}
              <ContextMenuItem>
                <Trash size="16" />
                <span><Obfuscate text="Remove from Library" /></span>
              </ContextMenuItem>
            {/snippet}
          </ConfirmDialog>
        {:else}
          <ContextMenuItem onclick={() => storage.install(data.id)}>
            <Plus size="16" />
            <span><Obfuscate text="Add to Library" /></span>
          </ContextMenuItem>
        {/if}
      {:else}
        {#if storage.active[data.id]}
          <ContextMenuItem onclick={() => storage.resumeActive(data.id)}>
            <Pause size="16" />
            <span><Obfuscate text="Resume" /></span>
          </ContextMenuItem>
          <ContextMenuItem onclick={() => storage.quitActive(data.id)}>
            <X size="16" />
            <span><Obfuscate text="Quit" /></span>
          </ContextMenuItem>
        {:else}
          <ContextMenuItem onclick={() => storage.setActive(data.id)}>
            <Play size="16" />
            <span><Obfuscate text="Play" /></span>
          </ContextMenuItem>
        {/if}
        {#if storage.favorites.includes(data.id)}
          <ContextMenuItem onclick={() => storage.removeFavorite(data.id)}>
            <Star size="16" variant="solid" />
            <span><Obfuscate text="Remove Favorite" /></span>
          </ContextMenuItem>
        {:else}
          <ContextMenuItem onclick={() => storage.addFavorite(data.id)}>
            <Star size="16" />
            <span><Obfuscate text="Add Favorite" /></span>
          </ContextMenuItem>
        {/if}
        <ConfirmDialog
          title="Remove from Library?"
          description="This will permanently remove this game. All data and stats will be deleted."
          confirmLabel="Remove"
          onconfirm={() => storage.uninstall(data.id)}
        >
          {#snippet trigger()}
            <ContextMenuItem>
              <Trash size="16" />
              <span><Obfuscate text="Remove from Library" /></span>
            </ContextMenuItem>
          {/snippet}
        </ConfirmDialog>
      {/if}
    </ContextMenuContent>
  </ContextMenu>
  <div
    class="flex flex-col group-data-[cards-style=compact]/card:hidden not-group-data-[cards-style=compact]/card:pt-2 group-data-[cards-style=showcase]/card:px-1"
  >
    <div class="flex items-center">
      <a
        href={storeLink}
        class="text-nowrap overflow-hidden text-ellipsis text-sm font-medium cursor-pointer md:pr-2 flex-1 min-w-0"
      >
        <Obfuscate text={data.title} />
      </a>
      <div
        class="hidden md:flex opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 group-data-[cards-style=showcase]/card:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity text-muted items-center shrink-0"
      >
        {#if buttons === "default"}
          {#if storage.active[data.id]}
            <div class="flex gap-2">
              <button
                aria-label="Hold"
                onclick={(e) => storage.resumeActive(data.id)}
                class="cursor-pointer"
              >
                <Pause size="16" />
              </button>
              <button
                aria-label="Close"
                onclick={(e) => storage.quitActive(data.id)}
                class="cursor-pointer"
              >
                <X size="18" />
              </button>
            </div>
          {:else}
            <button
              aria-label="Open"
              onclick={(e) => storage.setActive(data.id)}
              class="cursor-pointer"
            >
              <Play size="16" />
            </button>
          {/if}
        {/if}
        {#if buttons === "store"}
          {#if storage.installed.includes(data.id)}
            {#if storage.active[data.id]}
              <div class="flex gap-2">
                <button
                  aria-label="Hold"
                  onclick={(e) => storage.resumeActive(data.id)}
                  class="cursor-pointer"
                >
                  <Pause size="16" />
                </button>
                <button
                  aria-label="Close"
                  onclick={(e) => storage.quitActive(data.id)}
                  class="cursor-pointer"
                >
                  <X size="18" />
                </button>
              </div>
            {:else}
              <button
                aria-label="Open"
                onclick={(e) => storage.setActive(data.id)}
                class="cursor-pointer"
              >
                <Play size="16" />
              </button>
            {/if}
          {:else}
            <button
              aria-label="Save"
              onclick={() => storage.install(data.id)}
              class="cursor-pointer"
            >
              <Plus size="16" />
            </button>
          {/if}
        {/if}
      </div>
    </div>
    {#if storage.settings.cards === "showcase"}
      <a href={storeLink} class="text-xs text-muted no-underline truncate">
        <Obfuscate text={data.developer} />
      </a>
    {/if}
  </div>
</div>
