<script>
  import Head from "#lib/components/Head.svelte";
  import { Search, SearchX, X } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { companies, emulators } from "#lib/emulators";
  import { openLink } from "#lib/links";
  import { emuItemUrl } from "#lib/routes.js";
  import { filterAndRankEmulators } from "#lib/search.js";
  import { removeURLParam, setURLParam } from "#lib/utils";
  import { page } from "$app/state";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";

  let searchQuery = $state(page.data.search || "");
  let filterCompany = $state("");

  if (page.data.company) {
    if (companies.includes(page.data.company)) {
      filterCompany = page.data.company;
    }
  }

  let filteredEmulators = $derived(
    filterAndRankEmulators(
      emulators.filter((item) =>
        filterCompany ? item.company === filterCompany : true,
      ),
      searchQuery,
    ),
  );
</script>

<Head title="Obsidian" />

<div
  class="flex flex-col md:flex-row md:items-center gap-2 p-4 bg-background sticky top-0 z-10"
>
  <InputGroup class="w-full md:w-96 md:shrink-0">
    <InputGroupAddon>
      <Search size="16" class="text-muted" />
    </InputGroupAddon>
    <InputGroupInput
      oninput={(e) =>
        e.target.value
          ? setURLParam("search", e.target.value)
          : removeURLParam("search")}
      bind:value={searchQuery}
      placeholder="Search"
    />
    {#if searchQuery.length > 0}
      <InputGroupAddon>
        <button
          class="cursor-pointer text-muted"
          onclick={() => ((searchQuery = ""), removeURLParam("search"))}
        >
          <X size="16" />
        </button>
      </InputGroupAddon>
    {/if}
  </InputGroup>
  <div
    class="flex gap-2 overflow-x-auto overflow-y-hidden scrollbar-none min-w-0"
  >
    <Button
      variant="outline"
      onclick={() => ((filterCompany = ""), removeURLParam("company"))}
      data-active={filterCompany === ""}
      class="shrink-0 data-[active=true]:bg-secondary"
    >
      <Obfuscate text="All" />
    </Button>
    {#each companies as company}
      <Button
        variant="outline"
        onclick={() => (
          (filterCompany = company),
          setURLParam("company", company)
        )}
        data-active={filterCompany === company}
        class="shrink-0 data-[active=true]:bg-secondary"
      >
        <Obfuscate text={company} />
      </Button>
    {/each}
  </div>
</div>
<div class="flex flex-col px-4">
  <div
    class="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3 sm:gap-4"
  >
    {#each filteredEmulators as item (item.id)}
      <a
        class="w-full cursor-pointer flex flex-col gap-2 bg-card rounded-lg p-2 text-sm border border-border"
        href={emuItemUrl(item.id)}
      >
        <div
          class="aspect-square bg-secondary rounded-md flex items-center justify-center"
        >
          <item.icon class="size-3/5" />
        </div>
        <div class="flex flex-col">
          <span class="font-medium truncate">
            <Obfuscate text={item.shortTitle || item.title} />
          </span>
          <span class="text-xs text-muted">
            <Obfuscate text={item.company} />
          </span>
        </div>
      </a>
    {/each}
  </div>
</div>
{#if filteredEmulators.length === 0}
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
          text="Try checking for typos or adjusting your search terms. Join our Discord server to request an emulator."
        />
      </p>
    </div>
    <Button onclick={() => openLink("discord")}>
      <SiDiscord title="" size="16" />
      <span><Obfuscate text="Join Discord Server" /></span>
    </Button>
  </div>
{/if}
