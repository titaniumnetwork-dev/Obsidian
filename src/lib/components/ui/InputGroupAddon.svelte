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
  class={cn("flex items-center first:pl-2 last:pr-2", className)}
  {...restProps}
>
  {@render children?.()}
</div>
