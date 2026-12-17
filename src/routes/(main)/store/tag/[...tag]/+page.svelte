<script lang="ts">
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import { filterAndRankGames } from "#lib/search.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { getStoreSearch } from "#lib/storeSearch.ts";

  let { data } = $props();

  const searchQuery = getStoreSearch();

  let sortedLibrary = $derived(
    filterAndRankGames(
      storage.catalog.filter((item) =>
        data.tag ? item.tags.some((itemTag) => data.tag === itemTag) : true,
      ),
      searchQuery(),
    ),
  );
</script>

<Cards title={data.tag} data={sortedLibrary} link="/store/" buttons="store" />
{#if !sortedLibrary.length}
  <NoResults
    description="Try checking for typos or adjusting your search terms. Join our Discord server to request a game."
    discord
  />
{/if}
