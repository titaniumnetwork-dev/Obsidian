<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";
  import { getCommand } from "./context.ts";

  let {
    class: className,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> = $props();
  const ctx = getCommand();

  ctx.resetItems();
</script>

<div
  class={cn(
    "flex flex-col gap-1 p-1 min-h-0 overflow-y-auto overscroll-contain scroll-py-1",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
