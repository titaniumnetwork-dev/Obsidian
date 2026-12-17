<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    class: className,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div class={cn("text-center py-5 text-sm", className)} {...restProps}>
  {@render children?.()}
</div>
