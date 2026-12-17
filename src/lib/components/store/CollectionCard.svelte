<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { artFallback } from "#lib/art.ts";
  import { ChevronRight } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { collectionUrl } from "#lib/routes.ts";

  import type { ResolvedCollection } from "#lib/types.ts";

  let {
    collection,
    class: className = "",
  }: { collection: ResolvedCollection; class?: string } = $props();

  const covers = $derived(collection.items.slice(0, 3));
  const coverStep = $derived(covers.length === 2 ? 42 : 22);
</script>

<a
  href={collectionUrl(collection.id)}
  class={"group/collection flex items-center gap-3.5 p-2.5 pr-3.5 rounded-xl border border-border bg-card hover:bg-secondary transition-colors min-w-0 " +
    className}
>
  <div class="relative shrink-0 w-24 h-18">
    {#if covers.length === 1}
      <img
        {@attach artFallback}
        src={"/cdn/assets/assets/" + covers[0].id + "/hero.webp"}
        alt=""
        loading="lazy"
        draggable="false"
        class="size-full object-cover rounded-md bg-secondary border-2 border-card group-hover/collection:border-secondary transition-colors"
      />
    {:else}
      {#each covers as item, i (item.id)}
        <img
          {@attach artFallback}
          src={"/cdn/assets/assets/" + item.id + "/cover.webp"}
          alt=""
          loading="lazy"
          draggable="false"
          style="left: {i * coverStep}px"
          class="absolute top-0 h-18 w-13.5 object-cover rounded-md bg-secondary border-2 border-card group-hover/collection:border-secondary transition-colors"
        />
      {/each}
    {/if}
  </div>
  <div class="flex flex-col flex-1 min-w-0">
    <span class="text-sm font-semibold truncate">
      <Obfuscate text={collection.title} />
    </span>
    <span class="text-xs text-muted">
      <Obfuscate
        text={t("store.titleCount", { count: collection.items.length })}
      />
    </span>
  </div>
  <ChevronRight
    size="16"
    class="shrink-0 text-muted group-hover/collection:text-foreground transition-colors"
  />
</a>
