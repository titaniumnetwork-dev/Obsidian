<script>
  import { ArrowDownUp, Check, ChevronDown } from "#lib/components/icons";
  import { SORT_OPTIONS, sortLabel } from "#lib/sorting.js";
  import { twMerge } from "tailwind-merge";
  import Obfuscate from "./Obfuscate.svelte";

  let {
    value,
    onchange,
    align = "right",
    compact = false,
    class: className,
  } = $props();

  let node;

  function handleWindowClick(event) {
    if (node && !node.contains(event.target)) node.removeAttribute("open");
  }

  function select(next) {
    onchange?.(next);
    node?.removeAttribute("open");
  }
</script>

<svelte:window onclick={handleWindowClick} />

<details
  bind:this={node}
  class={twMerge(
    "relative bg-input/30 rounded-lg border border-input h-9 shrink-0",
    className,
  )}
>
  <summary
    class="flex gap-1.5 cursor-pointer text-sm justify-between items-center h-full select-none px-2"
  >
    <ArrowDownUp size="16" class="shrink-0" />
    <span class={compact ? "hidden sm:inline" : ""}>
      <Obfuscate text="Sort: " />
    </span>
    <span class={compact ? "truncate max-w-24 sm:max-w-none" : ""}>
      <Obfuscate text={sortLabel(value)} />
    </span>
    <ChevronDown size="16" class="shrink-0" />
  </summary>
  <div
    class={[
      "absolute min-w-[calc(100%+2px)] w-max max-w-[calc(100vw-4rem)] mt-2.5 bg-card rounded-lg max-h-60 overflow-y-auto border border-input z-10 flex flex-col p-1 shadow-md",
      align === "left" ? "left-0" : "right-0",
    ]}
  >
    {#each SORT_OPTIONS as option (option.value)}
      <button
        type="button"
        class="rounded-md flex items-center px-2 py-1.5 gap-2 cursor-pointer hover:bg-secondary text-sm transition-colors justify-between"
        aria-pressed={value === option.value}
        onclick={() => select(option.value)}
      >
        <span><Obfuscate text={option.label} /></span>
        {#if value === option.value}
          <Check size="16" />
        {/if}
      </button>
    {/each}
  </div>
</details>
