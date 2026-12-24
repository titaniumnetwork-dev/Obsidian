<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import NoResults from "#lib/components/ui/NoResults.svelte";
  import Head from "#lib/components/Head.svelte";
  import { Search, X } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import InputGroup from "#lib/components/ui/InputGroup.svelte";
  import InputGroupAddon from "#lib/components/ui/InputGroupAddon.svelte";
  import InputGroupInput from "#lib/components/ui/InputGroupInput.svelte";
  import EmulatorTile from "#lib/components/EmulatorTile.svelte";
  import SectionHeader from "#lib/components/store/SectionHeader.svelte";
  import { companies, emulators, type Emulator } from "#lib/emulators.ts";
  import { readRecentEmulators } from "#lib/recentEmulators.ts";
  import { filterAndRankEmulators } from "#lib/search.ts";
  import { isDefined } from "#lib/guards.ts";
  import { removeURLParam, setURLParam } from "#lib/utils.ts";
  import { page } from "$app/state";
  import { onMount } from "svelte";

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

  let recentIds = $state<string[]>([]);

  onMount(() => {
    recentIds = readRecentEmulators();
  });

  const grouped = $derived(!filterCompany && searchQuery.trim() === "");

  const recent = $derived(
    recentIds
      .map((id) => emulators.find((emu) => emu.id === id))
      .filter(isDefined),
  );

  const groups = $derived(
    companies
      .map((company) => ({
        company,
        items: filteredEmulators.filter((emu) => emu.company === company),
      }))
      .filter((group) => group.items.length > 0),
  );
</script>

<Head title={t("nav.emulation")} />

{#snippet grid(items: Emulator[], detail: "company" | "formats")}
  <div
    class="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2 sm:gap-3 px-4"
  >
    {#each items as item (item.id)}
      <EmulatorTile emulator={item} {detail} />
    {/each}
  </div>
{/snippet}

<div
  class="flex flex-col md:flex-row md:items-center gap-2 p-4 bg-background sticky top-0 z-10 max-md:-mt-page-inset max-md:pt-[calc(1rem+var(--spacing-page-inset))] max-md:-top-page-inset"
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
      placeholder={t("emulation.searchEmulators")}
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
      <Obfuscate text={t("emulation.all")} />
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
{#if grouped}
  <div class="flex flex-col gap-6 pb-6">
    {#if recent.length > 0}
      <section class="flex flex-col gap-3">
        <SectionHeader title={t("emulation.recentlyUsed")} />
        {@render grid(recent, "company")}
      </section>
    {/if}
    {#each groups as group (group.company)}
      <section class="flex flex-col gap-3">
        <SectionHeader
          title={group.company}
          subtitle={t("emulation.systemCount", { count: group.items.length })}
        />
        {@render grid(group.items, "formats")}
      </section>
    {/each}
  </div>
{:else if filteredEmulators.length > 0}
  <div class="pb-6">
    {@render grid(filteredEmulators, "company")}
  </div>
{/if}
{#if filteredEmulators.length === 0}
  <NoResults description={t("emulation.tryCheckingForTyposOr")} discord />
{/if}
