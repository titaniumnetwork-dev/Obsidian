<script>
  import { artFallback } from "#lib/art.js";
  import Logo from "#lib/assets/logo.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    Download,
    Gamepad,
    Library,
    MessageSquare,
    Pause,
    Play,
    Plus,
    Store,
  } from "#lib/components/icons";
  import NativeBanner from "#lib/components/NativeBanner.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import Pill from "#lib/components/ui/Pill.svelte";
  import { dailyPick, lastPlayedItem } from "#lib/discover.js";
  import { carousel, featured } from "#lib/featured.js";
  import { openLink } from "#lib/links.js";
  import { pwa } from "#lib/pwa.svelte";
  import { ROUTES, itemRouteUrl, libraryItemUrl } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte.js";
  import { useToday } from "#lib/today.svelte.js";
  import { unlockTheme } from "#lib/unlockTheme.js";
  import { goto } from "$app/navigation";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";

  if (storage.settings.libraryMode) {
    goto("/library");
  }

  const catalogById = $derived(
    new Map(storage.catalog.map((item) => [item.id, item])),
  );
  const pick = (ids) => ids.map((id) => catalogById.get(id)).filter(Boolean);

  const featuredData = $derived(pick(featured));
  const heroGames = $derived(pick(carousel).slice(0, 6));
  const today = useToday();
  const runningId = $derived(
    Object.entries(storage.active)
      .filter(([id]) => catalogById.has(id))
      .sort(([, a], [, b]) => (b.startTime ?? 0) - (a.startTime ?? 0))[0]?.[0],
  );
  const lastPlayed = $derived(
    runningId
      ? catalogById.get(runningId)
      : lastPlayedItem(storage.catalog, storage.installed, storage.playTime),
  );
  const running = $derived(Boolean(runningId));
  const dayPick = $derived(dailyPick(storage.catalog, today.current));
  const moreGames = $derived(
    heroGames
      .filter((item) => item.id !== lastPlayed?.id && item.id !== dayPick?.id)
      .slice(0, 3),
  );

  function resume() {
    if (running) storage.resumeActive(lastPlayed.id);
    else storage.setActive(lastPlayed.id);
  }

  function addPick() {
    storage.install(dayPick.id);
    goto(libraryItemUrl(dayPick.id));
  }

  const recentlyAddedData = $derived(
    storage.catalog.toSorted((a, b) => b.dateAdded - a.dateAdded),
  );

  let clickCount = 0;
  let timeoutId;

  function handleRapidClick() {
    clickCount++;

    clearTimeout(timeoutId);

    if (clickCount >= 10) {
      unlockTheme("Space");
      clickCount = 0;
    } else {
      timeoutId = setTimeout(() => {
        clickCount = 0;
      }, 1000);
    }
  }

  async function installApp() {
    if (pwa.installPrompt) {
      await pwa.installPrompt.prompt();
      const { outcome } = await pwa.installPrompt.userChoice;
      if (outcome === "accepted") {
        pwa.installPrompt = null;
      }
    }
  }
</script>

<Head />

<div class="flex flex-col pt-4 gap-6 md:gap-10">
  <div class="px-4">
    <div
      class="bg-card border border-border rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]"
    >
      <div
        class="p-5 sm:p-6 md:p-8 flex flex-col justify-center gap-3.5 md:gap-4"
      >
        <div class="flex items-center gap-3 md:gap-4">
          <Logo
            onclick={handleRapidClick}
            class="logo size-11 sm:size-12 md:size-14 shrink-0"
          />
          <h1 class="text-4xl md:text-5xl font-bold">Obsidian</h1>
        </div>
        <p class="max-w-lg text-sm md:text-base text-muted md:text-foreground">
          <Obfuscate
            class="pointer-events-none"
            text="An unblocked games website with full web ports, preserved Flash titles, and retro console emulators. Your save data and playtime are stored locally."
          />
        </p>
        <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1">
          <Button href="/store" class="col-span-2 justify-center sm:w-auto">
            <Store size="16" />
            <span>
              <Obfuscate text={`Browse ${storage.catalog.length} Games`} />
            </span>
          </Button>
          <Button variant="outline" href="/library" class="justify-center">
            <Library size="16" />
            <span><Obfuscate text="Your Library" /></span>
          </Button>
          <Button
            variant="outline"
            href={ROUTES.emulation}
            class="justify-center"
          >
            <Gamepad size="16" />
            <span><Obfuscate text="Emulation" /></span>
          </Button>
        </div>
      </div>
      {#if lastPlayed}
        <div class="overflow-hidden lg:max-h-80">
          <div
            class="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-2.5 sm:gap-3 px-5 pb-5 lg:p-4"
          >
            <div
              class="relative col-span-2 rounded-lg border border-border overflow-hidden flex items-end"
            >
              <a
                href={libraryItemUrl(lastPlayed.id)}
                aria-label={lastPlayed.title}
                class="absolute inset-0"
              >
                <img
                  {@attach artFallback}
                  draggable="false"
                  alt=""
                  src={"/cdn/assets/assets/" + lastPlayed.id + "/hero.webp"}
                  class="w-full h-full object-cover object-[center_40%] cover-hover bg-secondary"
                />
              </a>
              <div class="absolute inset-0 art-scrim pointer-events-none"></div>
              <Pill
                size="sm"
                class="absolute top-1.5 left-1.5 pointer-events-none"
              >
                <Obfuscate text={running ? "Playing now" : "Jump back in"} />
              </Pill>
              <div
                class="relative w-full pointer-events-none flex items-end gap-3 p-3 sm:p-4"
              >
                <p
                  class="flex-1 min-w-0 text-lg sm:text-xl font-bold tracking-tight truncate"
                >
                  <Obfuscate text={lastPlayed.title} />
                </p>
                <Button onclick={resume} class="pointer-events-auto shrink-0">
                  {#if running}
                    <Pause size="16" />
                    <span><Obfuscate text="Resume" /></span>
                  {:else}
                    <Play size="16" />
                    <span><Obfuscate text="Play" /></span>
                  {/if}
                </Button>
              </div>
            </div>
            {#if dayPick}
              <div
                class="relative aspect-2/3 rounded-lg border border-border overflow-hidden"
              >
                <a
                  href={itemRouteUrl(
                    dayPick.id,
                    storage.installed.includes(dayPick.id),
                  )}
                  aria-label={dayPick.title}
                  class="block size-full"
                >
                  <img
                    {@attach artFallback}
                    draggable="false"
                    alt=""
                    src={"/cdn/assets/assets/" + dayPick.id + "/cover.webp"}
                    class="w-full h-full object-cover cover-hover bg-secondary"
                  />
                </a>
                <Pill
                  size="sm"
                  class="absolute top-1.5 left-1.5 max-w-[calc(100%-0.75rem)] pointer-events-none"
                >
                  <span class="truncate xl:hidden">
                    <Obfuscate text="Today" />
                  </span>
                  <span class="truncate hidden xl:inline">
                    <Obfuscate text="Pick of the day" />
                  </span>
                </Pill>
                {#if !storage.installed.includes(dayPick.id)}
                  <Button
                    variant="overlay"
                    size="sm"
                    onclick={addPick}
                    class="absolute inset-x-2 bottom-2 justify-center"
                  >
                    <Plus size="16" />
                    <span><Obfuscate text="Add" /></span>
                  </Button>
                {/if}
              </div>
            {/if}
            {#each moreGames as item, index (item.id)}
              <a
                href={itemRouteUrl(
                  item.id,
                  storage.installed.includes(item.id),
                )}
                aria-label={item.title}
                class={[
                  "aspect-2/3 rounded-lg border border-border overflow-hidden [mask-image:linear-gradient(to_bottom,black,transparent_5rem)]",
                  index < 2 ? "hidden sm:block" : "hidden lg:block",
                  index < 2 &&
                    "sm:[mask-image:none] lg:[mask-image:linear-gradient(to_bottom,black,transparent_5rem)]",
                ]}
              >
                <img
                  {@attach artFallback}
                  draggable="false"
                  loading="lazy"
                  alt=""
                  src={"/cdn/assets/assets/" + item.id + "/cover.webp"}
                  class="w-full h-full object-cover cover-hover bg-secondary"
                />
              </a>
            {/each}
          </div>
        </div>
      {:else if heroGames.length > 0}
        <div class="relative overflow-hidden max-h-32 sm:max-h-40 lg:max-h-80">
          <div
            class="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2.5 sm:gap-3 px-5 pb-4 lg:p-4 [&>*:nth-child(n+4)]:hidden sm:[&>*:nth-child(n+4)]:block"
          >
            {#each heroGames as item (item.id)}
              <a
                href={itemRouteUrl(
                  item.id,
                  storage.installed.includes(item.id),
                )}
                aria-label={item.title}
                class="aspect-2/3 rounded-lg border border-border overflow-hidden block"
              >
                <img
                  {@attach artFallback}
                  draggable="false"
                  loading="lazy"
                  alt=""
                  src={"/cdn/assets/assets/" + item.id + "/cover.webp"}
                  class="w-full h-full object-cover cover-hover bg-secondary"
                />
              </a>
            {/each}
          </div>
          <div
            class="pointer-events-none absolute inset-0 bg-linear-to-t from-card via-transparent to-transparent"
          ></div>
        </div>
      {/if}
    </div>
  </div>
  <div>
    <Cards
      title="Featured"
      data={featuredData}
      buttons="store"
      link="/store/"
      row={2}
    />
  </div>
  <NativeBanner />
  <div>
    <Cards
      title="Recently added"
      data={recentlyAddedData}
      buttons="store"
      link="/store/"
      newBadge={true}
      row={true}
    />
  </div>
  <Card class="flex-col sm:flex-row sm:items-center mx-4" size="sm">
    {#if pwa.installPrompt}
      <div class="flex flex-col gap-1 min-w-0">
        <p class="font-medium">
          <Obfuscate text="Install Obsidian as an app" />
        </p>
        <p class="text-sm text-muted">
          <Obfuscate
            text="Launch full-screen from your desktop or home screen without browser tabs."
          />
        </p>
      </div>
      <Button
        class="w-full sm:w-auto sm:ml-auto justify-center shrink-0"
        onclick={installApp}
      >
        <Download size="16" />
        <span><Obfuscate text="Install App" /></span>
      </Button>
    {:else}
      <div class="flex items-start sm:items-center gap-4 min-w-0">
        <MessageSquare class="shrink-0 mt-0.5 sm:mt-0" />
        <div class="flex flex-col gap-1 min-w-0">
          <p class="font-medium">
            <Obfuscate text="Join the TN Community" />
          </p>
          <p class="text-sm text-muted">
            <Obfuscate
              text="Request games, report bugs, or hang out with other players in the TitaniumNetwork Discord."
            />
          </p>
        </div>
      </div>
      <Button
        onclick={() => openLink("discord")}
        class="w-full sm:w-auto sm:ml-auto justify-center shrink-0"
      >
        <SiDiscord title="" size="16" />
        <span><Obfuscate text="Join Discord Server" /></span>
      </Button>
    {/if}
  </Card>
</div>
