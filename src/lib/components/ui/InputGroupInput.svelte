<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    class: className,
    value = $bindable(""),
    ...restProps
  }: HTMLInputAttributes = $props();
</script>

<input
  bind:value
  class={cn(
    "w-full h-full px-2.5 not-first:pl-1.5 not-last:pr-1.5 outline-none text-sm placeholder:text-muted",
    className,
  )}
  {...restProps}
/>
