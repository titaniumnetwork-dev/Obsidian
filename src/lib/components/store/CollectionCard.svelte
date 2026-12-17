<script>
  import { artFallback } from "#lib/art.js";
  import { ChevronRight } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { collectionUrl } from "#lib/routes.js";

  let { collection, class: className = "" } = $props();
</script>

<a
  href={collectionUrl(collection.id)}
  class={"group/collection flex items-center gap-3.5 p-2.5 pr-3.5 rounded-xl border border-border bg-card hover:bg-secondary transition-colors min-w-0 " +
    className}
>
  <div class="relative shrink-0 w-24 h-18">
    {#each collection.items.slice(0, 3) as item, i (item.id)}
      <img
        {@attach artFallback}
        src={"/cdn/assets/assets/" + item.id + "/cover.webp"}
        alt=""
        loading="lazy"
        draggable="false"
        style="left: {i * 22}px"
        class="absolute top-0 h-18 w-13.5 object-cover rounded-md bg-secondary border-2 border-card group-hover/collection:border-secondary transition-colors"
      />
    {/each}
  </div>
  <div class="flex flex-col flex-1 min-w-0">
    <span class="text-sm font-semibold truncate">
      <Obfuscate text={collection.title} />
    </span>
    <span class="text-xs text-muted">
      <Obfuscate
        text={collection.items.length +
          (collection.items.length === 1 ? " title" : " titles")}
      />
    </span>
  </div>
  <ChevronRight
    size="16"
    class="shrink-0 text-muted group-hover/collection:text-foreground transition-colors"
  />
</a>
