<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Card from "#lib/components/Card.svelte";
  import { ChevronRight } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { storage } from "#lib/storage.svelte.ts";
  import type { CatalogItem } from "#lib/types.ts";
  import SectionHeader from "./SectionHeader.svelte";

  let {
    title,
    subtitle,
    items,
    href,
    linkText,
    newCount = 0,
  }: {
    title: string;
    subtitle?: string;
    items: CatalogItem[];
    href?: string;
    linkText?: string;
    newCount?: number;
  } = $props();
</script>

{#if items.length > 0}
  <section class="flex flex-col gap-3">
    <SectionHeader {title} {subtitle}>
      {#if href}
        <Button variant="link" size="sm" {href}>
          <span><Obfuscate text={linkText ?? t("common.seeAll")} /></span>
          <ChevronRight size="16" />
        </Button>
      {/if}
    </SectionHeader>
    <div
      data-cards-style={storage.settings.cards}
      class="group/shelf flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none px-4 scroll-px-4 snap-x snap-mandatory overscroll-x-contain"
    >
      {#each items as item, index (item.id)}
        <div
          class="shrink-0 snap-start w-36 sm:w-44 group-data-[cards-style=compact]/shelf:w-28 sm:group-data-[cards-style=compact]/shelf:w-36 group-data-[cards-style=showcase]/shelf:w-48 sm:group-data-[cards-style=showcase]/shelf:w-56"
        >
          <Card
            data={item}
            link="/store/"
            buttons="store"
            newBadge={index < newCount}
          />
        </div>
      {/each}
    </div>
  </section>
{/if}
