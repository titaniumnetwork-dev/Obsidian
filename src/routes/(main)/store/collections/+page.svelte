<script>
  import CollectionCard from "#lib/components/store/CollectionCard.svelte";
  import SectionHeader from "#lib/components/store/SectionHeader.svelte";
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import { resolveCollections } from "#lib/discover.js";
  import { compareAlphabetical, filterAndRankGames } from "#lib/search.js";
  import { storage } from "#lib/storage.svelte.js";
  import { getContext } from "svelte";

  let searchQuery = getContext("searchQuery");

  let catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );

  let collections = $derived(
    resolveCollections(storage.collections, catalogById)
      .filter((collection) => collection.items.length > 0)
      .map((collection) => ({ ...collection, tags: [] })),
  );

  let results = $derived(
    filterAndRankGames(collections, searchQuery(), compareAlphabetical),
  );
</script>

{#if results.length > 0}
  <section class="flex flex-col gap-3">
    <SectionHeader title="Collections" />
    <div
      class="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 px-4 pb-4"
    >
      {#each results as collection (collection.id)}
        <CollectionCard {collection} />
      {/each}
    </div>
  </section>
{:else if collections.length > 0}
  <NoResults
    description="Try checking for typos or adjusting your search terms. Join our Discord server to suggest a collection."
    discord
  />
{/if}
