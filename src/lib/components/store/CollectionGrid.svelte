<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { ChevronRight } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import CollectionCard from "./CollectionCard.svelte";
  import SectionHeader from "./SectionHeader.svelte";

  import type { ResolvedCollection } from "#lib/types.ts";

  let { collections }: { collections: ResolvedCollection[] } = $props();
</script>

{#if collections.length > 0}
  <section class="flex flex-col gap-3">
    <SectionHeader title={t("common.collections")}>
      <Button variant="link" size="sm" href="/store/collections">
        <span><Obfuscate text={t("store.seeAllCollections")} /></span>
        <ChevronRight size="16" />
      </Button>
    </SectionHeader>
    <div
      class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 px-4 max-sm:[&>*:nth-child(n+5)]:hidden"
    >
      {#each collections as collection (collection.id)}
        <CollectionCard {collection} />
      {/each}
    </div>
  </section>
{/if}
