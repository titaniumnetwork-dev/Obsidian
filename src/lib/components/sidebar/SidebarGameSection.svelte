<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { artFallback } from "#lib/art.ts";
  import { Pause, Play, Star, Trash, X } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import ConfirmDialog from "#lib/components/ui/ConfirmDialog.svelte";
  import ContextMenu from "#lib/components/ui/ContextMenu.svelte";
  import ContextMenuContent from "#lib/components/ui/ContextMenuContent.svelte";
  import ContextMenuItem from "#lib/components/ui/ContextMenuItem.svelte";
  import ContextMenuTrigger from "#lib/components/ui/ContextMenuTrigger.svelte";
  import { itemRouteUrl, libraryItemUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  import type { CatalogItem } from "#lib/types.ts";

  let {
    title,
    items,
    running = false,
  }: { title: string; items: CatalogItem[]; running?: boolean } = $props();

  function remove(id: string) {
    storage.uninstall(id);

    if (page.url.pathname === "/library/" + id) {
      goto("/library");
    }
  }
</script>

{#if items.length > 0}
  <div>
    <p
      data-slide={"section:" + title}
      class="h-8 px-4 text-xs font-medium text-muted flex items-center shrink-0 group-data-[collapsed=true]:hidden overflow-hidden whitespace-nowrap"
    >
      <Obfuscate text={title} />
    </p>
    <hr class="mb-4 mx-2 text-border group-data-[collapsed=false]:hidden" />
    <div class="p-2 pt-0 flex flex-col gap-1">
      {#each items as item (item.id)}
        {const favorite = $derived(storage.favorites.includes(item.id))}
        <ContextMenu>
          <ContextMenuTrigger>
            <a
              href={running
                ? itemRouteUrl(item.id, storage.installed.includes(item.id))
                : libraryItemUrl(item.id)}
              data-current={page.url.pathname === "/library/" + item.id}
              data-slide={item.id}
              class="relative cursor-pointer group-data-[collapsed=false]:h-12 group-data-[collapsed=true]:h-8 group-data-[collapsed=false]:w-full group-data-[collapsed=true]:w-8 rounded-md text-sm flex items-center justify-between group-data-[collapsed=false]:p-2 gap-2 data-[current=false]:data-[context-menu=true]:bg-secondary data-[current=false]:hover:bg-secondary transition-colors data-[current=true]:bg-secondary whitespace-nowrap group-data-[collapsed=true]:justify-center"
            >
              <div class="flex gap-2 items-center overflow-hidden">
                <img
                  {@attach artFallback}
                  draggable="false"
                  loading="lazy"
                  alt=""
                  class="shrink-0 group-data-[collapsed=false]:size-8 group-data-[collapsed=true]:size-4 rounded-sm"
                  src={"/cdn/assets/assets/" + item.id + "/icon.webp"}
                />
                <span
                  class="group-data-[collapsed=true]:hidden overflow-hidden text-ellipsis"
                >
                  <Obfuscate text={item.title} />
                </span>
              </div>
            </a>
          </ContextMenuTrigger>
          <ContextMenuContent>
            {#if running}
              <ContextMenuItem onclick={() => storage.resumeActive(item.id)}>
                <Pause size="16" />
                <span><Obfuscate text={t("common.resume")} /></span>
              </ContextMenuItem>
              <ContextMenuItem onclick={() => storage.quitActive(item.id)}>
                <X size="16" />
                <span><Obfuscate text={t("common.quit")} /></span>
              </ContextMenuItem>
            {:else}
              <ContextMenuItem onclick={() => storage.setActive(item.id)}>
                <Play size="16" />
                <span><Obfuscate text={t("common.play")} /></span>
              </ContextMenuItem>
            {/if}
            {#if favorite}
              <ContextMenuItem onclick={() => storage.removeFavorite(item.id)}>
                <Star size="16" variant="solid" />
                <span><Obfuscate text={t("common.removeFavorite")} /></span>
              </ContextMenuItem>
            {:else}
              <ContextMenuItem onclick={() => storage.addFavorite(item.id)}>
                <Star size="16" />
                <span><Obfuscate text={t("common.addFavorite")} /></span>
              </ContextMenuItem>
            {/if}
            <ConfirmDialog
              title={t("sidebar.removeFromLibrary")}
              description={t("sidebar.thisWillPermanentlyRemoveThis")}
              confirmLabel={t("common.remove")}
              onconfirm={() => remove(item.id)}
            >
              {#snippet trigger()}
                <ContextMenuItem>
                  <Trash size="16" />
                  <span>
                    <Obfuscate text={t("common.removeFromLibrary")} />
                  </span>
                </ContextMenuItem>
              {/snippet}
            </ConfirmDialog>
          </ContextMenuContent>
        </ContextMenu>
      {/each}
    </div>
  </div>
{/if}
