<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { getContextMenu } from "./context.ts";

  let {
    children,
    onclick,
    ...restProps
  }: Omit<HTMLButtonAttributes, "onclick"> & {
    onclick?: (event: MouseEvent) => void;
  } = $props();
  const ctx = getContextMenu();

  function handleClick(e: MouseEvent) {
    if (onclick) onclick(e);
    ctx.close();
  }
</script>

<button
  onclick={handleClick}
  class="select-none flex items-center gap-2 rounded-md text-sm px-2 py-1.5 cursor-pointer transition-colors hover:bg-secondary"
  {...restProps}
>
  {@render children?.()}
</button>
