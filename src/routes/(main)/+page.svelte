<script>
  import Logo from "#lib/assets/logo.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    Download,
    Gamepad,
    Library,
    MessageSquare,
    Store,
  } from "#lib/components/icons";
  import NativeBanner from "#lib/components/NativeBanner.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import { carousel, featured } from "#lib/featured.js";
  import { openLink } from "#lib/links.js";
  import { pwa } from "#lib/pwa.svelte";
  import { ROUTES, itemRouteUrl } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte.js";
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
      {#if heroGames.length > 0}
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
                class="group/hero aspect-2/3 rounded-lg border border-border overflow-hidden block hover:border-primary transition-colors"
              >
                <img
                  draggable="false"
                  loading="lazy"
                  alt=""
                  src={"/cdn/assets/assets/" + item.id + "/cover.webp"}
                  class="w-full h-full object-cover transition-transform duration-300 group-hover/hero:scale-105 motion-reduce:transition-none"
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
      title="Recently Added"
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
