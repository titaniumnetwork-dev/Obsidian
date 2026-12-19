<script lang="ts">
  import { Check } from "#lib/components/icons/index.ts";
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    label,
    badge,
    actions,
    active = false,
    preview,
    class: className,
    ...restProps
  }: HTMLButtonAttributes & {
    label: Snippet;
    badge?: Snippet;
    actions?: Snippet;
    active?: boolean;
    preview: Snippet;
  } = $props();
</script>

{#snippet tile()}
  <button
    type="button"
    aria-pressed={active}
    class={cn(
      "group/tile flex flex-col gap-2 p-1.5 rounded-xl border border-input bg-input/30 text-left cursor-pointer transition-colors hover:not-selected:bg-secondary selected:bg-secondary",
      actions && "size-full",
      className,
    )}
    {...restProps}
  >
    <div
      class="h-16 w-full rounded-lg overflow-hidden flex items-center justify-center"
    >
      {@render preview()}
    </div>
    <div class="flex items-center justify-between gap-1.5 px-1 pb-0.5 min-w-0">
      <span class="flex items-center gap-1.5 min-w-0">
        <span class="text-xs font-medium truncate">{@render label()}</span>
        {@render badge?.()}
      </span>
      <span
        class="size-4 shrink-0 rounded-full bg-primary text-primary-foreground items-center justify-center hidden group-selected/tile:flex"
      >
        <Check size="11" />
      </span>
    </div>
  </button>
{/snippet}

{#if actions}
  <div class="relative">
    {@render tile()}
    <div class="absolute top-1.5 inset-x-1.5 h-16 rounded-lg overflow-hidden">
      {@render actions()}
    </div>
  </div>
{:else}
  {@render tile()}
{/if}
