<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { ArrowDownUp, ChevronDown } from "#lib/components/icons/index.ts";
  import {
    SORT_OPTIONS,
    sortLabel,
    type SortMode,
    type SortOption,
  } from "#lib/sorting.ts";
  import Obfuscate from "./Obfuscate.svelte";
  import Dropdown from "./ui/Dropdown.svelte";
  import DropdownItem from "./ui/DropdownItem.svelte";

  let {
    value,
    onchange,
    options = SORT_OPTIONS,
    align = "end",
    compact = false,
    menuClass,
  }: {
    value: string;
    onchange: (value: SortMode) => void;
    options?: SortOption[];
    align?: "start" | "end";
    compact?: boolean;
    menuClass?: string;
  } = $props();
</script>

<Dropdown {align} {menuClass}>
  {#snippet trigger()}
    <ArrowDownUp size="16" class="shrink-0" />
    <span class={compact ? "hidden sm:inline" : ""}>
      <Obfuscate text={t("sort.sort")} />
    </span>
    <span class={compact ? "truncate max-w-24 sm:max-w-none" : ""}>
      <Obfuscate text={t(sortLabel(value, options) ?? "sort.name")} />
    </span>
    <ChevronDown
      size="16"
      class="shrink-0 text-muted {compact ? 'hidden sm:block' : ''}"
    />
  {/snippet}
  {#snippet children(close)}
    {#each options as option (option.value)}
      <DropdownItem
        selected={value === option.value}
        onclick={() => {
          onchange?.(option.value);
          close();
        }}
      >
        <Obfuscate text={t(option.label)} />
      </DropdownItem>
    {/each}
  {/snippet}
</Dropdown>
