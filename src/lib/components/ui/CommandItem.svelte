<script lang="ts">
  import { onMount } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import {
    getCommand,
    type CommandContext,
    type CommandItemHandle,
  } from "./context.ts";
  import { cn } from "tailwind-variants";

  let {
    class: className,
    children,
    onselect,
    ...restProps
  }: Omit<HTMLButtonAttributes, "onselect"> & {
    onselect?: (event: Event, ctx: CommandContext) => void;
  } = $props();
  const ctx = getCommand();

  let element = $state<HTMLButtonElement | null>(null);

  const itemInstance: CommandItemHandle = {
    get element() {
      return element;
    },
    onSelect: (e) => onselect?.(e, ctx),
  };

  onMount(() => {
    return ctx.registerItem(itemInstance);
  });

  function handlePointerMove() {
    const index = ctx.getItemIndex(itemInstance);
    if (index !== -1) {
      ctx.updateSelection(index);
    }
  }
</script>

<button
  bind:this={element}
  type="button"
  onpointermove={handlePointerMove}
  class={cn(
    "w-full rounded-lg transition-colors data-[selected=true]:bg-secondary flex items-center gap-2 text-sm px-2 py-1.5 cursor-pointer truncate",
    className,
  )}
  onclick={(e) => onselect?.(e, ctx)}
  {...restProps}
>
  {@render children?.()}
</button>
