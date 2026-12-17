<script>
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import { filterAndRankGames } from "#lib/search.js";
  import { storage } from "#lib/storage.svelte";
  import { getContext } from "svelte";

  let { data } = $props();

  let searchQuery = getContext("searchQuery");

  let sortedLibrary = $derived(
    filterAndRankGames(
      (storage.collections[data.collection]?.items || [])
        .map((itemId) => storage.catalog.find((item) => item.id === itemId))
        .filter(Boolean),
      searchQuery(),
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
