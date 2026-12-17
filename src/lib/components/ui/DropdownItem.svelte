<script lang="ts">
  import { Check } from "#lib/components/icons/index.ts";
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    selected = false,
    children,
    class: className,
    ...restProps
  }: HTMLButtonAttributes & {
    selected?: boolean;
    children: Snippet;
  } = $props();
</script>

<button
  type="button"
  aria-pressed={selected}
  class={cn(
    "flex items-center justify-between gap-4 px-2 py-1.5 rounded-md text-sm text-left cursor-pointer transition-colors hover:bg-secondary",
    className,
  )}
  {...restProps}
>
  <span class="min-w-0 truncate">{@render children()}</span>
  <Check size="16" class={selected ? "shrink-0" : "shrink-0 invisible"} />
</button>
