<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { ChevronRight } from "#lib/components/icons/index.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import Card from "./Card.svelte";
  import Obfuscate from "./Obfuscate.svelte";
  import type { CatalogItem } from "#lib/types.ts";
  import Button from "./ui/Button.svelte";

  let {
    data,
    link = "/library/",
    buttons = "default",
    title,
    row = false,
    viewAll,
    newBadge = false,
    cols = $bindable(5),
  }: {
    data: CatalogItem[];
    link?: string;
    buttons?: "default" | "store";
    title?: string;
    row?: boolean | number;
    viewAll?: string;
    newBadge?: boolean;
    cols?: number;
  } = $props();

  let gridNode = $state<HTMLDivElement | null>(null);
  let gridWidth = $state(0);

  const rowCount = $derived(
    row === true ? 1 : typeof row === "number" && row > 0 ? row : 0,
  );

  $effect(() => {
    gridWidth;
    storage.settings.cards;
    if (!gridNode) return;

    const tracks = getComputedStyle(gridNode).gridTemplateColumns;
    if (tracks && tracks !== "none") {
      cols = tracks.split(" ").length;
    }
  });

  const newData = $derived(
    rowCount > 0 ? data.slice(0, rowCount * cols) : data,
  );
</script>

<div class="group flex flex-col px-4 gap-4">
  {#if data.length > 0}
    {#if title}
      {#if viewAll}
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-lg font-semibold flex items-center">
            <Obfuscate text={title} />
          </h2>
          <Button variant="link" href={viewAll}>
            <span><Obfuscate text={t("card.viewAll")} /></span>
            <ChevronRight size="16" />
          </Button>
        </div>
      {:else}
        <h2 class="text-lg font-semibold flex items-center">
          <Obfuscate text={title} />
        </h2>
      {/if}
    {/if}
    <div
      bind:this={gridNode}
      bind:clientWidth={gridWidth}
      data-cards-style={storage.settings.cards}
      class="grid data-[cards-style=compact]:grid-cols-3 sm:data-[cards-style=compact]:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] data-[cards-style=default]:grid-cols-2 sm:data-[cards-style=default]:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] data-[cards-style=showcase]:grid-cols-2 sm:data-[cards-style=showcase]:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-3 sm:gap-4"
    >
      {#each newData as item (item.id)}
        <Card data={item} {link} {buttons} {newBadge} />
      {/each}
    </div>
  {/if}
</div>
