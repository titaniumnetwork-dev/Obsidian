<script>
  import { twMerge } from "tailwind-merge";

  let { href, children, class: className, ...restProps } = $props();

  const classes = $derived(
    twMerge(
      "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left cursor-pointer outline-none transition-colors hover:bg-secondary focus-visible:bg-secondary data-[active=true]:bg-secondary",
      className,
    ),
  );
</script>

{#if href}
  <a {href} class={classes} {...restProps}>{@render children()}</a>
{:else}
  <button type="button" class={classes} {...restProps}>
    {@render children()}
  </button>
{/if}
