<script lang="ts">
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Head from "#lib/components/Head.svelte";
  import { Search, X } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import { companies, emulators } from "#lib/emulators.ts";
  import { emuItemUrl } from "#lib/routes.ts";
  import { filterAndRankEmulators } from "#lib/search.ts";
  import { removeURLParam, setURLParam } from "#lib/utils.ts";
  import { page } from "$app/state";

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
  class="flex flex-col md:flex-row md:items-center gap-2 p-4 bg-background sticky top-0 z-10 max-md:-mt-safe-top max-md:pt-[calc(1rem+var(--spacing-safe-top))] max-md:-top-safe-top"
>
  <InputGroup class="w-full md:w-96 md:shrink-0">
    <InputGroupAddon>
      <Search size="16" class="text-muted" />
    </InputGroupAddon>
    <InputGroupInput
      oninput={(e) =>
        e.currentTarget.value
          ? setURLParam("search", e.currentTarget.value)
          : removeURLParam("search")}
      bind:value={searchQuery}
      placeholder="Search emulators"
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
      aria-pressed={filterCompany === ""}
      class="shrink-0"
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
        aria-pressed={filterCompany === company}
        class="shrink-0"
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
  <NoResults
    description="Try checking for typos or adjusting your search terms. Join our Discord server to request an emulator."
    discord
  />
{/if}
