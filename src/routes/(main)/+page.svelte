<script>
  import Logo from "#lib/assets/logo.svelte";
  import Cards from "#lib/components/Cards.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    Download,
    Gamepad,
    Library,
    MessageSquare,
    Sparkles,
    Store,
  } from "#lib/components/icons";
  import NativeBanner from "#lib/components/NativeBanner.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import { carousel, featured } from "#lib/featured.js";
  import { links } from "#lib/links.js";
  import { pwa } from "#lib/pwa.svelte";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { toast } from "svelte-sonner";
  let { data } = $props();

  if (storage.settings.libraryMode) {
    goto("/library");
  }

  let featuredData = featured
    .map((id) => storage.catalog.find((item) => item.id === id))
    .filter(Boolean);

  let heroGames = $derived(
    carousel
      .map((id) => storage.catalog.find((item) => item.id === id))
      .filter(Boolean)
      .slice(0, 6),
  );

  let recentlyAddedData = $derived(
    [...storage.catalog].sort((a, b) => {
      return b.dateAdded - a.dateAdded;
    }),
  );

  let clickCount = $state(0);
  let timeoutId;

  function handleRapidClick() {
    clickCount++;

    clearTimeout(timeoutId);

    if (clickCount >= 10) {
      if (!storage.hiddenThemes.includes("Space")) {
        storage.addHiddenTheme("Space");
        storage.updateTheme("Space");
        toast("Theme Unlocked", {
          description: "You unlocked the Space theme!",
          position: "bottom-center",
          icon: Sparkles,
          action: {
            label: "Settings",
            onClick: () => goto("/settings/appearance"),
          },
        });
      }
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

<div class="flex flex-col pt-4 gap-10">
  <div class="px-4">
    <div
      class="bg-card border border-border rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]"
    >
      <div class="p-8 flex flex-col justify-center gap-4">
        <div class="flex items-center gap-4">
          <Logo onclick={handleRapidClick} class="logo size-14 shrink-0" />
          <h1 class="text-5xl font-bold">Obsidian</h1>
        </div>
        <p class="max-w-lg">
          An <Obfuscate
            class="pointer-events-none"
            text="unblocked"
          />{" "}<Obfuscate class="pointer-events-none" text="games" /> website with
          full web ports, preserved Flash titles, and retro console emulators. Your
          save data and playtime are stored locally.
        </p>
        <div class="flex flex-wrap gap-2 pt-1">
          <Button href="/store">
            <Store size="16" />
            <span>Browse {storage.catalog.length} <Obfuscate text="Games"></Obfuscate></span>
          </Button>
          <Button variant="outline" href="/library">
            <Library size="16" />
            <span>Your Library</span>
          </Button>
          <Button variant="outline" href="/emulation">
            <Gamepad size="16" />
            <span>Emulation</span>
          </Button>
        </div>
      </div>
      {#if heroGames.length > 0}
        <div class="relative hidden lg:block overflow-hidden max-h-80">
          <div class="grid grid-cols-3 gap-3 p-4">
            {#each heroGames as item (item.id)}
              <a
                href={(storage.installed.includes(item.id)
                  ? "/library/"
                  : "/store/") + item.id}
                class="aspect-2/3 rounded-lg border border-border overflow-hidden block"
              >
                <img
                  draggable="false"
                  loading="lazy"
                  alt={item.title + " cover"}
                  src={"/cdn/assets/assets/" + item.id + "/cover.webp"}
                  class="w-full h-full object-cover"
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
  <Card class="flex-row items-center mx-4" size="sm">
    {#if pwa.installPrompt}
      <div class="flex-col gap-1">
        <p class="font-medium">Install Obsidian as an app</p>
        <p class="text-sm text-muted">
          Launch full-screen from your desktop or home screen without browser
          tabs.
        </p>
      </div>
      <Button class="ml-auto" onclick={installApp}>
        <Download size="16" />
        <span>Install App</span>
      </Button>
    {:else}
      <MessageSquare class="shrink-0" />
      <div class="flex-col gap-1">
        <p class="font-medium">
          Join the <Obfuscate text="TN"></Obfuscate> Community
        </p>
        <p class="text-sm text-muted">
          Request <Obfuscate text="games"></Obfuscate>, report bugs, or hang out
          with other players in the <Obfuscate text="TitaniumNetwork"
          ></Obfuscate> Discord.
        </p>
      </div>
      <Button href={links.discord} class="ml-auto">
        <SiDiscord size="16" />
        <span>Join Discord Server</span>
      </Button>
    {/if}
  </Card>
</div>
