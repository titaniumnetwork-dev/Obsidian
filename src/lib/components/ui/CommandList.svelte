<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { getCommand } from "./context.ts";

  let {
    class: className,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> = $props();
  const ctx = getCommand();

  ctx.resetItems();
</script>

<div class={className} {...restProps}>
  {@render children?.()}
</div>
