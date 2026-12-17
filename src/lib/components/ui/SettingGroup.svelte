<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    title,
    action,
    children,
    class: className,
    ...restProps
  }: Omit<HTMLAttributes<HTMLElement>, "title"> & {
    title?: string;
    action?: Snippet;
    children: Snippet;
  } = $props();
</script>

<section class="flex flex-col gap-2.5" {...restProps}>
  {#if title || action}
    <div
      class="flex items-end justify-between gap-3 px-0.5 {action
        ? 'min-h-8'
        : ''}"
    >
      {#if title}
        <h2 class="text-sm font-semibold">{title}</h2>
      {/if}
      {@render action?.()}
    </div>
  {/if}
  <div
    class={cn(
      "flex flex-col rounded-xl border border-border bg-card text-sm divide-y divide-border",
      className,
    )}
  >
    {@render children()}
  </div>
</section>
