<script module>
  let savedRows = 2;
  let savedSort = "alphabetical";
</script>

<script>
  import Cards from "#lib/components/Cards.svelte";
  import {
    CarFront,
    Castle,
    Crosshair,
    Dice5,
    Factory,
    Footprints,
    Gamepad2,
    Ghost,
    Joystick,
    LoaderCircle,
    Puzzle,
    SearchX,
    Shield,
    Sword,
  } from "#lib/components/icons";
  import NativeBanner from "#lib/components/NativeBanner.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import CollectionGrid from "#lib/components/store/CollectionGrid.svelte";
  import FeaturedHero from "#lib/components/store/FeaturedHero.svelte";
  import GenreGrid from "#lib/components/store/GenreGrid.svelte";
  import PickOfTheDay from "#lib/components/store/PickOfTheDay.svelte";
  import SectionHeader from "#lib/components/store/SectionHeader.svelte";
  import Shelf from "#lib/components/store/Shelf.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import {
    lastPlayedItem,
    popularIn,
    resolveCollections,
    similarTo,
    storeCollections,
  } from "#lib/discover.js";
  import {
    carousel,
    collections as pinnedCollections,
    featured,
    popular,
  } from "#lib/featured.js";
  import { openLink } from "#lib/links";
  import { storeItemUrl, tagUrl } from "#lib/routes.js";
  import { filterAndRankGames } from "#lib/search.js";
  import { gameComparator, STORE_SORT_OPTIONS } from "#lib/sorting.js";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { getContext } from "svelte";

  let searchQuery = getContext("searchQuery");

  const GENRES = [
    { tag: "Action", title: "Action", icon: Sword },
    { tag: "Platformer", title: "Platformers", icon: Footprints },
    { tag: "Roguelite", title: "Roguelites", icon: Dice5 },
    { tag: "Shooter", title: "Shooters", icon: Crosshair },
    { tag: "Horror", title: "Horror", icon: Ghost },
    { tag: "Puzzle", title: "Puzzles", icon: Puzzle },
    { tag: "Strategy", title: "Strategy", icon: Castle },
    { tag: "Racing", title: "Racing", icon: CarFront },
    { tag: "Arcade", title: "Arcade", icon: Joystick },
    { tag: "Simulation", title: "Simulation", icon: Factory },
    { tag: "RPG", title: "RPG", icon: Shield },
    { tag: "Retro", title: "Retro", icon: Gamepad2 },
  ];

  const POPULAR = [
    { tag: "Action", title: "Action" },
    { tag: "Puzzle", title: "Puzzles" },
    { tag: "Horror", title: "Horror" },
  ];

  let catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );

  const resolveIds = (ids) =>
    ids.map((id) => catalogById.get(id)).filter(Boolean);

  let carouselData = $derived(resolveIds(carousel));

  let recentSource = $derived(
    lastPlayedItem(storage.catalog, storage.installed, storage.playTime),
  );

  let becauseData = $derived(
    similarTo(recentSource, storage.catalog, storage.installed),
  );

  let recentlyAddedData = $derived(
    storage.catalog
      .toSorted((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0))
      .slice(0, 16),
  );

  let popularRows = $derived(
    POPULAR.map((genre) => ({
      ...genre,
      items: popularIn(genre.tag, storage.catalog, popular, featured),
    })),
  );

  let allCollections = $derived(
    resolveCollections(storage.collections, catalogById),
  );

  let collections = $derived(
    storeCollections(allCollections, pinnedCollections, storage.installed),
  );

  const pickRandom = (e) => {
    if (storage.catalog.length === 0) return;

    e.currentTarget.children[0].classList.add("animate-shake");
    setTimeout(() => {
      goto(
        storeItemUrl(
          storage.catalog[Math.floor(Math.random() * storage.catalog.length)]
            .id,
        ),
      );
    }, 300);
  };

  let sort = $state(savedSort);

  $effect(() => {
    savedSort = sort;
  });

  let sortedLibrary = $derived(
    filterAndRankGames(
      storage.catalog,
      searchQuery(),
      gameComparator(sort, storage.playTime),
    ),
  );

  const rowsPerBatch = 2;
  let rowsToShow = $state(savedRows);
  let cols = $state(5);
  let sentinelNode = $state(null);

  $effect(() => {
    savedRows = rowsToShow;
  });

  let hasMoreItems = $derived(rowsToShow * cols < storage.catalog.length);

  $effect(() => {
    if (!sentinelNode || searchQuery() || !hasMoreItems) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreItems) {
          rowsToShow += rowsPerBatch;
        }
      },
      { threshold: 0, rootMargin: "0px 0px 200px 0px" },
    );

    observer.observe(sentinelNode);

    return () => observer.disconnect();
  });
</script>

<div class="flex flex-col gap-4">
  {#if !searchQuery()}
    <FeaturedHero items={carouselData} />
    <NativeBanner />
    <div class="flex flex-col gap-8 mt-2">
      {#if recentSource}
        <Shelf
          title={"Because you play " + recentSource.title}
          items={becauseData}
        />
      {/if}
      <PickOfTheDay catalog={storage.catalog} />
      <Shelf title="Recently added" items={recentlyAddedData} newCount={4} />
      <GenreGrid genres={GENRES} catalog={storage.catalog} />
      <Shelf
        title={"Popular in " + popularRows[0].title}
        items={popularRows[0].items}
        href={tagUrl(popularRows[0].tag)}
        linkText={"See all " + popularRows[0].title}
      />
      <CollectionGrid {collections} />
      {#each popularRows.slice(1) as row (row.tag)}
        <Shelf
          title={"Popular in " + row.title}
          items={row.items}
          href={tagUrl(row.tag)}
          linkText={"See all " + row.title}
        />
      {/each}
      <Card class="flex-col sm:flex-row sm:items-center mx-4" size="sm">
        <div class="flex flex-col gap-1 min-w-0">
          <p class="font-medium">
            <Obfuscate text="Not sure what to play?" />
          </p>
          <p class="text-sm text-muted">
            <Obfuscate text="Roll a random pick from the whole catalog." />
          </p>
        </div>
        <Button
          class="w-full sm:w-auto sm:ml-auto justify-center shrink-0"
          onclick={pickRandom}
        >
          <Dice5 size="16" />
          <span class="pointer-events-none">
            <Obfuscate text="Random pick" />
          </span>
        </Button>
      </Card>
      <section class="flex flex-col gap-3">
        <SectionHeader
          title="All games"
          subtitle={storage.catalog.length + " titles"}
        >
          <SortMenu
            value={sort}
            options={STORE_SORT_OPTIONS}
            onchange={(value) => (sort = value)}
            compact
          />
        </SectionHeader>
        <Cards
          data={sortedLibrary}
          row={rowsToShow}
          link="/store/"
          buttons="store"
          bind:cols
        />
      </section>
    </div>
    {#if hasMoreItems}
      <div
        bind:this={sentinelNode}
        class="mt-8 w-full flex items-center justify-center"
      >
        <LoaderCircle class="text-muted animate-spin" />
      </div>
    {/if}
  {:else}
    <Cards data={sortedLibrary} link="/store/" buttons="store" />
  {/if}
</div>
{#if storage.catalog.length > 0 && sortedLibrary.length === 0}
  <div
    class="flex flex-col gap-4 h-full w-full justify-center items-center px-4 py-8"
  >
    <div class="flex flex-col gap-2 max-w-sm items-center">
      <SearchX class="mb-2" size="32" />
      <p class="text-base font-medium text-center">
        <Obfuscate text="No results found" />
      </p>
      <p class="text-muted text-sm text-center text-balance">
        <Obfuscate
          text="Try checking for typos or adjusting your search terms. Join our Discord server to request a game."
        />
      </p>
    </div>
    <Button onclick={() => openLink("discord")}>
      <SiDiscord title="" size="16" />
      <span><Obfuscate text="Join Discord Server" /></span>
    </Button>
  </div>
{/if}
