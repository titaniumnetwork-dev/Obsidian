<script module>
  let savedRows = 2;
</script>

<script>
  import Cards from "#lib/components/Cards.svelte";
  import {
    CarFront,
    Check,
    ChevronLeft,
    ChevronRight,
    Crosshair,
    Dice5,
    Eye,
    Ghost,
    LoaderCircle,
    Plus,
    Puzzle,
    SearchX,
    Sword,
    Zap,
  } from "#lib/components/icons";
  import NativeBanner from "#lib/components/NativeBanner.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import { carousel, featured } from "#lib/featured.js";
  import { openLink } from "#lib/links";
  import { libraryItemUrl, storeItemUrl, tagUrl } from "#lib/routes.js";
  import { filterAndRankGames } from "#lib/search.js";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { getContext } from "svelte";

  let searchQuery = getContext("searchQuery");

  let carouselIndex = $state(0);
  let isHovered = $state(false);

  const next = (e) => {
    e.preventDefault();
    carouselIndex = (carouselIndex + 1) % carouselData.length;
  };

  const prev = (e) => {
    e.preventDefault();
    carouselIndex =
      (carouselIndex - 1 + carouselData.length) % carouselData.length;
  };

  const pickRandom = (e) => {
    if (storage.catalog.length === 0) return;

    e.target.children[0].classList.add("animate-shake");
    setTimeout(() => {
      e.target.children[0].classList.remove("animate-shake");
      goto(
        storeItemUrl(
          storage.catalog[Math.floor(Math.random() * storage.catalog.length)]
            .id,
        ),
      );
    }, 300);
  };

  let carouselData = $derived(
    carousel
      .map((id) => storage.catalog.find((item) => item.id === id))
      .filter(Boolean),
  );

  let featuredData = $derived(
    featured
      .map((id) => storage.catalog.find((item) => item.id === id))
      .filter(Boolean),
  );

  let recentlyAddedData = $derived(
    [...storage.catalog].sort((a, b) => {
      return b.dateAdded - a.dateAdded;
    }),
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
    if (isHovered || searchQuery() || carouselData.length <= 1) return;
    carouselIndex;

    const timer = setTimeout(() => {
      carouselIndex = (carouselIndex + 1) % carouselData.length;
    }, 5000);

    return () => clearTimeout(timer);
  });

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

  const getCollection = (id) =>
    (storage.collections[id]?.items || [])
      .map((itemId) => storage.catalog.find((item) => item.id === itemId))
      .filter(Boolean);

  const getByTag = (tag) =>
    storage.catalog.filter((item) =>
      item.tags.some((itemTag) => itemTag === tag),
    );

  let sortedLibrary = $derived(
    filterAndRankGames(storage.catalog, searchQuery()),
  );
</script>

<div class="flex flex-col gap-4">
  {#if !searchQuery()}
    <div class="shrink-0 p-4 pb-0 pt-0 flex flex-col gap-4 relative">
      <div
        role="region"
        aria-label="Featured Items Carousel"
        onmouseenter={() => (isHovered = true)}
        onmouseleave={() => (isHovered = false)}
        class="group overflow-hidden relative"
      >
        <div
          class="shrink-0 flex w-full transition-transform duration-500 ease-in-out gap-8"
          style="transform: translateX(calc(-{carouselIndex *
            100}% - {carouselIndex * 2}rem))"
        >
          {#each carouselData as item}
            <div
              style={"--hero: url('/cdn/assets/assets/" +
                item.id +
                "/hero.webp')"}
              class="shrink-0 [background:linear-gradient(to_top,var(--theme-card)35%,var(--color-overlay)100%)padding-box,var(--hero)center/cover_padding-box,var(--color-card)] md:[background:linear-gradient(to_left,var(--color-overlay)0%,var(--theme-card)60%)padding-box,var(--hero)left/cover_padding-box,var(--color-card)] w-full h-80 sm:h-88 md:h-96 flex flex-col items-start justify-between p-4 gap-4 rounded-lg border border-border relative"
            >
              <div
                class="hidden sm:flex absolute top-5 right-5 flex-wrap gap-2"
              >
                {#each item.tags as tag}
                  <a
                    href={tagUrl(tag)}
                    class="h-6 px-2 py-0.5 text-xs rounded-full bg-secondary flex items-center cursor-pointer"
                  >
                    <Obfuscate text={tag} />
                  </a>
                {/each}
              </div>
              <div
                class="h-full w-full flex gap-4 items-end pb-7 sm:pb-6 md:pb-0 md:items-center px-8 sm:px-12 md:px-13"
              >
                <div class="flex-1 flex items-center min-w-0">
                  <div class="w-full min-w-0">
                    <h1
                      class="text-2xl sm:text-4xl md:text-6xl font-bold mb-2 md:mb-4 w-full md:w-2/3 line-clamp-2"
                    >
                      <Obfuscate text={item.title} />
                    </h1>
                    <p
                      class="text-xs sm:text-sm md:text-base w-full md:w-2/3 mb-3 md:mb-4 line-clamp-2 md:line-clamp-3"
                    >
                      <Obfuscate text={item.description} />
                    </p>
                    {#if storage.installed.includes(item.id)}
                      <a
                        href={libraryItemUrl(item.id)}
                        class="bg-primary h-9 px-4 cursor-pointer rounded-full flex gap-1.5 items-center text-primary-foreground text-sm w-fit"
                      >
                        <Check size="16" />
                        <span><Obfuscate text="View in Library" /></span>
                      </a>
                    {:else}
                      <div class="flex flex-wrap gap-2">
                        <button
                          onclick={(e) => {
                            e.preventDefault();
                            storage.install(item.id);
                            goto(libraryItemUrl(item.id));
                          }}
                          class="bg-primary h-9 px-4 cursor-pointer rounded-full flex gap-1.5 items-center text-primary-foreground text-sm w-fit"
                        >
                          <Plus size="16" />
                          <span><Obfuscate text="Add to Library" /></span>
                        </button>
                        <a
                          href={storeItemUrl(item.id)}
                          class="bg-secondary border border-input h-9 px-4 cursor-pointer rounded-full flex gap-1.5 items-center text-sm w-fit"
                        >
                          <Eye size="16" />
                          <span><Obfuscate text="View" /></span>
                        </a>
                      </div>
                    {/if}
                  </div>
                </div>
              </div>
            </div>
          {/each}
        </div>
        <button
          aria-label="Previous Slide"
          onclick={prev}
          class="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-secondary border border-input size-7 sm:size-9 cursor-pointer rounded-full flex justify-center items-center shrink-0"
        >
          <ChevronLeft size="16" />
        </button>
        <button
          aria-label="Next Slide"
          onclick={next}
          class="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-secondary border border-input size-7 sm:size-9 cursor-pointer rounded-full flex justify-center items-center shrink-0"
        >
          <ChevronRight size="16" />
        </button>
        <div
          class="absolute right-0 left-0 bottom-2 md:bottom-4 w-fit mx-auto flex"
        >
          {#each carouselData as carouselPage, index}
            {@const current = index === carouselIndex}
            <button
              aria-label={"Carousel Slide " + index}
              onclick={() => (carouselIndex = index)}
              class="size-6 rounded-full cursor-pointer flex items-center justify-center"
            >
              <div
                class={"size-2.5 rounded-full transition-[background,width]" +
                  (current ? " bg-primary" : " bg-input")}
              ></div>
            </button>
          {/each}
        </div>
      </div>
    </div>
    <div class="flex flex-col px-4 gap-4">
      <h2 class="text-lg font-semibold flex items-center">
        <Obfuscate text="Genres" />
      </h2>
      <div class="grid grid-cols-3 md:grid-cols-6 gap-2.5 md:gap-4">
        <a
          href={tagUrl("Action")}
          class="flex flex-col items-center justify-center bg-card rounded-lg p-3.5 sm:p-5 md:p-6 text-sm border border-border gap-1.5 cursor-pointer"
        >
          <Sword />
          <p class="font-medium"><Obfuscate text="Action" /></p>
        </a>
        <a
          href={tagUrl("Puzzle")}
          class="flex flex-col items-center justify-center bg-card rounded-lg p-3.5 sm:p-5 md:p-6 text-sm border border-border gap-1.5 cursor-pointer"
        >
          <Puzzle />
          <p class="font-medium"><Obfuscate text="Puzzle" /></p>
        </a>
        <a
          href={tagUrl("Shooter")}
          class="flex flex-col items-center justify-center bg-card rounded-lg p-3.5 sm:p-5 md:p-6 text-sm border border-border gap-1.5 cursor-pointer"
        >
          <Crosshair />
          <p class="font-medium"><Obfuscate text="Shooter" /></p>
        </a>
        <a
          href={tagUrl("Racing")}
          class="flex flex-col items-center justify-center bg-card rounded-lg p-3.5 sm:p-5 md:p-6 text-sm border border-border gap-1.5 cursor-pointer"
        >
          <CarFront />
          <p class="font-medium"><Obfuscate text="Racing" /></p>
        </a>
        <a
          href={tagUrl("Horror")}
          class="flex flex-col items-center justify-center bg-card rounded-lg p-3.5 sm:p-5 md:p-6 text-sm border border-border gap-1.5 cursor-pointer"
        >
          <Ghost />
          <p class="font-medium"><Obfuscate text="Horror" /></p>
        </a>
        <a
          href={tagUrl("Arcade")}
          class="flex flex-col items-center justify-center bg-card rounded-lg p-3.5 sm:p-5 md:p-6 text-sm border border-border gap-1.5 cursor-pointer"
        >
          <Zap />
          <p class="font-medium"><Obfuscate text="Arcade" /></p>
        </a>
      </div>
    </div>
    <NativeBanner />
    <Cards
      title="Featured"
      data={featuredData}
      link="/store/"
      buttons="store"
      row={2}
    />
    <Cards
      title="Recently Added"
      data={recentlyAddedData}
      buttons="store"
      link="/store/"
      newBadge={true}
      row={2}
    />
    <Card class="flex-col sm:flex-row sm:items-center mx-4" size="sm">
      <div class="flex flex-col gap-1 min-w-0">
        <p class="font-medium"><Obfuscate text="Not sure what to play?" /></p>
        <p class="text-sm text-muted">
          <Obfuscate
            text="Roll the dice and jump into a random game from the catalog."
          />
        </p>
      </div>
      <Button
        class="w-full sm:w-auto sm:ml-auto justify-center shrink-0"
        onclick={pickRandom}
      >
        <Dice5 size="16" />
        <span class="pointer-events-none">
          <Obfuscate text="Random Game" />
        </span>
      </Button>
    </Card>
    <Cards
      title="Action"
      row={true}
      viewAll={tagUrl("Action")}
      data={getByTag("Action")}
      link="/store/"
      buttons="store"
    />
    <div class="mx-4 py-4 rounded-xl border border-border bg-card">
      <Cards
        title="The Binding of Isaac Collection"
        data={getCollection("16fb74cb-d2be-4ae8-b621-62fd0d95b491")}
        link="/store/"
        buttons="store"
      />
    </div>
    <Cards
      title="Platformers"
      row={true}
      viewAll={tagUrl("Platformer")}
      data={getByTag("Platformer")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Roguelites"
      row={true}
      viewAll={tagUrl("Roguelite")}
      data={getByTag("Roguelite")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Shooters"
      row={true}
      viewAll={tagUrl("Shooter")}
      data={getByTag("Shooter")}
      link="/store/"
      buttons="store"
    />
    <div class="mx-4 py-4 rounded-xl border border-border bg-card">
      <Cards
        title="BTD Collection"
        data={getCollection("142e23ea-e81a-4ccf-9ba9-e1007f64738d")}
        link="/store/"
        buttons="store"
      />
    </div>
    <Cards
      title="Horror"
      row={true}
      viewAll={tagUrl("Horror")}
      data={getByTag("Horror")}
      link="/store/"
      buttons="store"
    />
    <div class="mx-4 py-4 rounded-xl border border-border bg-card">
      <Cards
        title="FNAF Collection"
        data={getCollection("90980804-79f0-433d-9103-c3294a3c7ff4")}
        row={true}
        viewAll={"/store/collection/90980804-79f0-433d-9103-c3294a3c7ff4"}
        link="/store/"
        buttons="store"
      />
    </div>
    <Cards
      title="Puzzles"
      row={true}
      viewAll={tagUrl("Puzzle")}
      data={getByTag("Puzzle")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Strategy"
      row={true}
      viewAll={tagUrl("Strategy")}
      data={getByTag("Strategy")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Racing"
      row={true}
      viewAll={tagUrl("Racing")}
      data={getByTag("Racing")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Driving"
      row={true}
      viewAll={tagUrl("Driving")}
      data={getByTag("Driving")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Arcade"
      row={true}
      viewAll={tagUrl("Arcade")}
      data={getByTag("Arcade")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Simulation"
      row={true}
      viewAll={tagUrl("Simulation")}
      data={getByTag("Simulation")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="RPG"
      row={true}
      viewAll={tagUrl("RPG")}
      data={getByTag("RPG")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="Retro"
      row={true}
      viewAll={tagUrl("Retro")}
      data={getByTag("Retro")}
      link="/store/"
      buttons="store"
    />
    <Cards
      title="All Games"
      data={sortedLibrary}
      row={rowsToShow}
      link="/store/"
      buttons="store"
      bind:cols
    />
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
