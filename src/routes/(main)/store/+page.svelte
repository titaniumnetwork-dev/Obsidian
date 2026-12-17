<script lang="ts" module>
  let savedRows = 2;
  let savedSort = "alphabetical";
</script>

<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import NoResults from "#lib/components/ui/NoResults.svelte";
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
    Shield,
    Sword,
  } from "#lib/components/icons/index.ts";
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
  } from "#lib/discover.ts";
  import { carousel, featured, popular } from "#lib/featured.ts";
  import { storeItemUrl, tagUrl } from "#lib/routes.ts";
  import { filterAndRankGames } from "#lib/search.ts";
  import { gameComparator, STORE_SORT_OPTIONS } from "#lib/sorting.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { goto } from "$app/navigation";
  import { isDefined } from "#lib/guards.ts";
  import { getStoreSearch } from "#lib/storeSearch.ts";

  const searchQuery = getStoreSearch();

  const GENRES = $derived([
    { tag: "Action", title: t("genres.action"), icon: Sword },
    { tag: "Platformer", title: t("genres.platformers"), icon: Footprints },
    { tag: "Roguelite", title: t("genres.roguelites"), icon: Dice5 },
    { tag: "Shooter", title: t("genres.shooters"), icon: Crosshair },
    { tag: "Horror", title: t("genres.horror"), icon: Ghost },
    { tag: "Puzzle", title: t("genres.puzzles"), icon: Puzzle },
    { tag: "Strategy", title: t("genres.strategy"), icon: Castle },
    { tag: "Racing", title: t("genres.racing"), icon: CarFront },
    { tag: "Arcade", title: t("genres.arcade"), icon: Joystick },
    { tag: "Simulation", title: t("genres.simulation"), icon: Factory },
    { tag: "RPG", title: t("genres.rpg"), icon: Shield },
    { tag: "Retro", title: t("genres.retro"), icon: Gamepad2 },
  ]);

  const POPULAR = $derived([
    { tag: "Action", title: t("genres.action") },
    { tag: "Puzzle", title: t("genres.puzzles") },
    { tag: "Horror", title: t("genres.horror") },
  ]);

  let catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );

  const resolveIds = (ids: string[]) =>
    ids.map((id) => catalogById.get(id)).filter(isDefined);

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

  let collections = $derived(storeCollections(allCollections));

  const pickRandom = (e: MouseEvent & { currentTarget: HTMLElement }) => {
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
  let sentinelNode = $state<HTMLDivElement | null>(null);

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
          title={t("store.becauseYouPlay", { title: recentSource.title })}
          items={becauseData}
        />
      {/if}
      <PickOfTheDay catalog={storage.catalog} />
      <Shelf
        title={t("store.recentlyAdded")}
        items={recentlyAddedData}
        newCount={4}
      />
      <GenreGrid genres={GENRES} catalog={storage.catalog} />
      <Shelf
        title={t("store.popularIn", { name: popularRows[0].title })}
        items={popularRows[0].items}
        href={tagUrl(popularRows[0].tag)}
        linkText={t("store.seeAllIn", { name: popularRows[0].title })}
      />
      <CollectionGrid {collections} />
      {#each popularRows.slice(1) as row (row.tag)}
        <Shelf
          title={t("store.popularIn", { name: row.title })}
          items={row.items}
          href={tagUrl(row.tag)}
          linkText={t("store.seeAllIn", { name: row.title })}
        />
      {/each}
      <Card class="flex-col sm:flex-row sm:items-center mx-4" size="sm">
        <div class="flex flex-col gap-1 min-w-0">
          <p class="font-medium">
            <Obfuscate text={t("store.notSureWhatToPlay")} />
          </p>
          <p class="text-sm text-muted">
            <Obfuscate text={t("store.rollARandomPickFrom")} />
          </p>
        </div>
        <Button
          class="w-full sm:w-auto sm:ml-auto justify-center shrink-0"
          onclick={pickRandom}
        >
          <Dice5 size="16" />
          <span class="pointer-events-none">
            <Obfuscate text={t("store.randomPick")} />
          </span>
        </Button>
      </Card>
      <section class="flex flex-col gap-3">
        <SectionHeader
          title={t("store.allGames")}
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
  <NoResults description={t("store.tryCheckingForTyposOr")} discord />
{/if}
