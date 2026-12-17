<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Pill from "#lib/components/ui/Pill.svelte";
  import { ART_PLACEHOLDER } from "#lib/art.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { dailyPick } from "#lib/discover.ts";
  import { storeItemUrl, tagUrl } from "#lib/routes.ts";
  import { useToday } from "#lib/today.svelte.ts";
  import StoreActions from "./StoreActions.svelte";
  import SectionHeader from "./SectionHeader.svelte";

  import type { CatalogItem } from "#lib/types.ts";

  let { catalog }: { catalog: CatalogItem[] } = $props();

  const today = useToday();

  let item = $derived(dailyPick(catalog, today.current));

  let dateLabel = $derived(
    today.current.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
  );
</script>

{#if item}
  <section class="flex flex-col gap-3">
    <SectionHeader title={t("store.pickOfTheDay")} subtitle={dateLabel} />
    <div
      style={`--hero: url('/cdn/assets/assets/${item.id}/hero.webp'); --art: url("${ART_PLACEHOLDER}")`}
      class="relative mx-4 min-h-64 sm:h-64 rounded-xl overflow-hidden flex flex-col justify-end [background:var(--hero)_center_40%/cover,var(--art),var(--color-secondary)]"
    >
      <a
        href={storeItemUrl(item.id)}
        aria-label={item.title}
        class="absolute inset-0 art-scrim"
      ></a>
      <div
        class="absolute top-4 right-4 left-4 flex flex-wrap justify-end gap-2"
      >
        {#each item.tags as tag (tag)}
          <Pill href={tagUrl(tag)}><Obfuscate text={tag} /></Pill>
        {/each}
      </div>
      <div
        class="relative pointer-events-none flex flex-col sm:flex-row sm:items-end gap-4 p-5 sm:px-6 sm:pb-6"
      >
        <div class="flex-1 min-w-0">
          <p class="text-2xl sm:text-3xl font-bold tracking-tight truncate">
            <Obfuscate text={item.title} />
          </p>
          <p class="mt-1 text-sm text-foreground line-clamp-1">
            <Obfuscate text={item.description} />
          </p>
        </div>
        <StoreActions
          {item}
          class="pointer-events-auto shrink-0 sm:flex-row-reverse"
        />
      </div>
    </div>
  </section>
{/if}
