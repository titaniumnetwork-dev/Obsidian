<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    class: className,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div
  class={cn(
    "flex items-center gap-3 h-9 px-3 border-t border-input text-xs text-muted shrink-0 pointer-coarse:hidden",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
