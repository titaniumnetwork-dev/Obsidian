<script>
  import Cards from "#lib/components/Cards.svelte";
  import { SearchX } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { emulators } from "#lib/emulators";
  import { openLink } from "#lib/links.js";
  import { filterAndRankGames } from "#lib/search.js";
  import { storage } from "#lib/storage.svelte";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { getContext } from "svelte";

  let { data } = $props();

  let searchQuery = getContext("searchQuery");

  let sortedLibrary = $derived(
    filterAndRankGames(
      storage.catalog.filter((item) => item.type === "Emulation"),
      searchQuery(),
    ),
  );
</script>

<div class="flex flex-col gap-4">
  {#each emulators as emulator}
    {@const items = sortedLibrary.filter(
      (item) => item?.emulator === emulator.id,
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
