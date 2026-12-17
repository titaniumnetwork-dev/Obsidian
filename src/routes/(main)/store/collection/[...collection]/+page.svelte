<script lang="ts">
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import { filterAndRankGames } from "#lib/search.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { isDefined } from "#lib/guards.ts";
  import { getStoreSearch } from "#lib/storeSearch.ts";

  let { data } = $props();

  const searchQuery = getStoreSearch();

  let sortedLibrary = $derived(
    filterAndRankGames(
      (storage.collections[data.collection]?.items || [])
        .map((itemId) => storage.catalog.find((item) => item.id === itemId))
        .filter(isDefined),
      searchQuery(),
      () => 0,
    ),
  );
</script>

<Cards
  title={storage.collections[data.collection]?.title
    ? storage.collections[data.collection].title + " Collection"
    : "Collection"}
  data={sortedLibrary}
  link="/store/"
  buttons="store"
/>
{#if !sortedLibrary.length}
  <NoResults
    description="Try checking for typos or adjusting your search terms. Join our Discord server to request a game."
    discord
  />
{/if}
