<script>
  import { ArrowDownUp, ChevronDown } from "#lib/components/icons";
  import { SORT_OPTIONS, sortLabel } from "#lib/sorting.js";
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
  } = $props();
</script>

<Dropdown {align} {menuClass}>
  {#snippet trigger()}
    <ArrowDownUp size="16" class="shrink-0" />
    <span class={compact ? "hidden sm:inline" : ""}>
      <Obfuscate text="Sort: " />
    </span>
    <span class={compact ? "truncate max-w-24 sm:max-w-none" : ""}>
      <Obfuscate text={sortLabel(value, options)} />
    </span>
    <ChevronDown size="16" class="shrink-0 text-muted" />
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
        <Obfuscate text={option.label} />
      </DropdownItem>
    {/each}
  {/snippet}
</Dropdown>
