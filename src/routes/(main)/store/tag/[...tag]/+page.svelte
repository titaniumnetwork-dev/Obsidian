<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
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
  <NoResults description={t("store.tryCheckingForTyposOr")} discord />
{/if}
