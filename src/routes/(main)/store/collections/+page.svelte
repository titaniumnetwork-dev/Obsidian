<script module>
  let savedSort = "alphabetical";
</script>

<script>
  import { SearchX } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import CollectionCard from "#lib/components/store/CollectionCard.svelte";
  import SectionHeader from "#lib/components/store/SectionHeader.svelte";
  import { resolveCollections } from "#lib/discover.js";
  import { compareAlphabetical, filterAndRankGames } from "#lib/search.js";
  import { storage } from "#lib/storage.svelte.js";
  import { getContext } from "svelte";

  const SORTS = [
    { value: "alphabetical", label: "Name" },
    { value: "alphabetical_reverse", label: "Name (Z-A)" },
    { value: "size", label: "Most titles" },
  ];

  const COMPARATORS = {
    alphabetical: compareAlphabetical,
    alphabetical_reverse: (a, b) => compareAlphabetical(b, a),
    size: (a, b) =>
      b.items.length - a.items.length || compareAlphabetical(a, b),
  };

  let searchQuery = getContext("searchQuery");

  let sort = $state(savedSort);

  $effect(() => {
    savedSort = sort;
  });

  let catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );

  let collections = $derived(
    resolveCollections(storage.collections, catalogById)
      .filter((collection) => collection.items.length > 0)
      .map((collection) => ({ ...collection, tags: [] })),
  );

  let results = $derived(
    filterAndRankGames(collections, searchQuery(), COMPARATORS[sort]),
  );
</script>

<section class="flex flex-col gap-3">
  <SectionHeader title="Collections">
    <SortMenu
      value={sort}
      options={SORTS}
      onchange={(value) => (sort = value)}
      compact
    />
  </SectionHeader>
  <div
    class="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 px-4 pb-4"
  >
    {#each results as collection (collection.id)}
      <CollectionCard {collection} />
    {/each}
  </div>
  {#if collections.length > 0 && results.length === 0}
    <div class="flex flex-col gap-2 items-center px-4 py-8 text-center">
      <SearchX class="mb-2" size="32" />
      <p class="text-base font-medium">
        <Obfuscate text="No collections match" />
      </p>
      <p class="text-muted text-sm">
        <Obfuscate text="Try a different name." />
      </p>
    </div>
  {/if}
</section>
