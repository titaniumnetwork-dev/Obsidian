<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import { emulators } from "#lib/emulators.ts";
  import { filterAndRankGames } from "#lib/search.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { getStoreSearch } from "#lib/storeSearch.ts";

  let { data } = $props();

  const searchQuery = getStoreSearch();

  let sortedLibrary = $derived(
    filterAndRankGames(
      storage.catalog.filter((item) => item.type === "Emulation"),
      searchQuery(),
    ),
  );
</script>

<div class="flex flex-col gap-4">
  {#each emulators as emulator}
    {const items = $derived(
      sortedLibrary.filter((item) => item?.emulator === emulator.id),
    )}
    {#if items.length > 0}
      <Cards
        title={emulator.title}
        data={items}
        link="/store/"
        buttons="store"
      />
    {/if}
  {/each}
</div>
{#if !sortedLibrary.length}
  <NoResults description={t("store.tryCheckingForTyposOr")} discord />
{/if}
