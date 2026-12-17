<script lang="ts">
  import type { Snippet } from "svelte";
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    href,
    disabled,
    children,
    class: className,
    ...restProps
  }: HTMLButtonAttributes &
    HTMLAnchorAttributes & {
      children: Snippet;
    } = $props();

  const classes = $derived(
    cn(
      "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left cursor-pointer outline-none transition-colors hover:bg-secondary focus-visible:bg-secondary data-[active=true]:bg-secondary",
      className,
    ),
  );
</script>

{#if href}
  <a {href} class={classes} {...restProps}>{@render children()}</a>
{:else}
  <button type="button" class={classes} {disabled} {...restProps}>
    {@render children()}
  </button>
{/if}
