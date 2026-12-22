<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Logo from "#lib/assets/logo.svelte";
  import { Dice5, Sidebar } from "#lib/components/icons/index.ts";
  import { isDefined } from "#lib/guards.ts";
  import { gameComparator } from "#lib/sorting.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { libraryItemUrl } from "#lib/routes.ts";
  import {
    compareSections,
    handleSlideVisibility,
    slideRows,
  } from "#lib/sidebarMotion.ts";
  import { revealNextAtTop, takeRevealAtTop } from "#lib/sidebarReveal.ts";
  import { afterNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import { untrack } from "svelte";
  import SidebarGameSection from "./sidebar/SidebarGameSection.svelte";
  import SidebarNav from "./sidebar/SidebarNav.svelte";
  import SidebarSearch from "./sidebar/SidebarSearch.svelte";
  import Button from "./ui/Button.svelte";
  import type { CatalogItem } from "#lib/types.ts";

  const libraryById = $derived(
    new Map(storage.library.map((item) => [item.id, item])),
  );
  const catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );
  const isRunning = (item: CatalogItem) => Boolean(storage.active[item.id]);
  const sortGames = $derived(
    gameComparator(storage.settings.sidebarSort, storage.playTime),
  );

  const currentlyPlayingData = $derived(
    Object.keys(storage.active)
      .sort(
        (a, b) =>
          (storage.active[b]?.startTime || 0) -
          (storage.active[a]?.startTime || 0),
      )
      .map((id) => catalogById.get(id))
      .filter(isDefined),
  );

  const favoritesData = $derived(
    storage.favorites
      .map((id) => libraryById.get(id))
      .filter(isDefined)
      .filter((item) => !isRunning(item))
      .toSorted(sortGames),
  );

  const filteredLibrary = $derived.by(() => {
    const favorites = new Set(storage.favorites);
    return storage.library
      .filter((item) => !favorites.has(item.id) && !isRunning(item))
      .toSorted(sortGames);
  });

  function toggleSidebar() {
    storage.updateSetting(
      "sidebarCollapsed",
      !storage.settings.sidebarCollapsed,
    );
  }

  function openRandom(e: MouseEvent & { currentTarget: HTMLElement }) {
    const choices = storage.library.filter(
      (item) => libraryItemUrl(item.id) !== page.url.pathname,
    );
    if (choices.length === 0) return;

    const icon = e.currentTarget.children[0];
    revealNextAtTop();
    icon.classList.add("animate-shake");
    setTimeout(() => {
      icon.classList.remove("animate-shake");
      goto(
        libraryItemUrl(choices[Math.floor(Math.random() * choices.length)].id),
      );
    }, 300);
  }

  let sidebarScrollEl: HTMLElement | undefined;
  let gameSections = $state<HTMLElement>();

  let lastSections = new Map<string, number>();
  $effect.pre(() => {
    const sections = new Map(
      [currentlyPlayingData, favoritesData, filteredLibrary].flatMap(
        (items, section) => items.map((item) => [item.id, section] as const),
      ),
    );
    const { moved, added, changed } = compareSections(lastSections, sections);
    lastSections = sections;
    if (sidebarScrollEl && changed) slideRows(sidebarScrollEl, moved, added);
  });

  let lastSort = untrack(() => storage.settings.sidebarSort);
  $effect(() => {
    const sort = storage.settings.sidebarSort;
    if (sort === lastSort) return;
    lastSort = sort;
    sidebarScrollEl?.scrollTo({ top: 0, behavior: "smooth" });
  });

  afterNavigate(() => {
    const revealAtTop = takeRevealAtTop();
    requestAnimationFrame(() => {
      const el = sidebarScrollEl?.querySelector('[data-current="true"]');
      if (!el) return;
      const scroller = sidebarScrollEl!;
      const box = scroller.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const visible = rect.top >= box.top && rect.bottom <= box.bottom;
      if (visible && !revealAtTop) return;
      scroller.scrollTo({
        top: scroller.scrollTop + rect.top - box.top,
        behavior: "smooth",
      });
    });
  });

  let online = $state(true);
</script>

<svelte:window bind:online />
<svelte:document onvisibilitychange={handleSlideVisibility} />

<div
  data-collapsed={storage.settings.sidebarCollapsed}
  class="sidebar relative z-20 group bg-card data-[collapsed=true]:w-12 data-[collapsed=false]:w-64 transition-[width] hidden md:flex flex-col gap-2 overflow-y-auto shrink-0 m-2 mr-0 rounded-xl border border-border box-content"
>
  <div class="bg-card sticky top-0 py-2 z-10">
    <div
      class="flex group-data-[collapsed=false]:items-center mx-2 gap-1 justify-between group-data-[collapsed=true]:flex-col overflow-hidden"
    >
      <div class="flex gap-2 items-center">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("sidebar.homeLogo")}
          href={storage.settings.libraryMode ? "/library" : "/"}
          onpointerdown={() =>
            sidebarScrollEl?.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <Logo class="size-5" />
        </Button>
        <p class="text-sm font-semibold group-data-[collapsed=true]:hidden">
          Obsidian
        </p>
      </div>
      <div
        class="flex gap-1 group-data-[collapsed=false]:items-center group-data-[collapsed=true]:flex-col"
      >
        {#if storage.settings.sidebarRandomButton}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("sidebar.random")}
            disabled={storage.library.length === 0}
            onclick={openRandom}
            class="text-muted hover:not-disabled:text-foreground"
          >
            <Dice5 class="pointer-events-none" size="16" />
          </Button>
        {/if}
        <SidebarSearch
          {online}
          currentlyPlaying={currentlyPlayingData}
          showButton={storage.settings.sidebarSearchButton}
        />
        {#if storage.settings.sidebarCollapseButton}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("sidebar.toggleSidebar")}
            onclick={toggleSidebar}
            class="text-muted hover:text-foreground"
          >
            <Sidebar size="16" />
          </Button>
        {/if}
      </div>
    </div>
  </div>
  <div
    bind:this={sidebarScrollEl}
    class="flex flex-col gap-2 overflow-auto flex-1 group-data-[collapsed=true]:scrollbar-none"
  >
    <div>
      <hr class="mb-4 mx-2 text-border group-data-[collapsed=false]:hidden" />
      <SidebarNav below={gameSections} />
    </div>
    <div bind:this={gameSections} class="flex flex-col gap-2">
      <SidebarGameSection
        title={t("sidebar.currentlyPlaying")}
        items={currentlyPlayingData}
        running
      />
      <SidebarGameSection
        title={t("sidebar.favorites")}
        items={favoritesData}
      />
      <SidebarGameSection title={t("common.library")} items={filteredLibrary} />
    </div>
  </div>
</div>
