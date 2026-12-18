<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  let {
    class: className,
    heading,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> & { heading?: string } = $props();
</script>

<div class={className} role="group" aria-label={heading} {...restProps}>
  {#if heading}
    <div class="text-muted text-xs font-medium px-2 py-1.5">
      {heading}
    </div>
  {/if}
  <div class="flex flex-col">
    {@render children?.()}
  </div>
</div>
