<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cn, tv } from "tailwind-variants";

  let {
    href,
    onclick,
    size,
    children,
    class: className,
    ...restProps
  }: Omit<HTMLAttributes<HTMLElement>, "onclick"> & {
    href?: string;
    onclick?: (event: MouseEvent) => void;
    size?: "default" | "sm";
    children: Snippet;
  } = $props();

  const pill = tv({
    base: "inline-flex items-center rounded-full bg-secondary text-xs min-w-0",
    variants: {
      size: {
        default: "h-6 px-2.5",
        sm: "h-5 px-2",
      },
      interactive: {
        true: "cursor-pointer transition-colors hover:bg-[color-mix(in_oklab,var(--color-secondary),var(--color-foreground)_12%)]",
      },
    },
    defaultVariants: { size: "default" },
  });

  const classes = $derived(
    cn(pill({ size, interactive: Boolean(href || onclick) }), className),
  );
</script>

{#if href}
  <a {href} class={classes} {...restProps}>{@render children()}</a>
{:else if onclick}
  <button type="button" {onclick} class={classes} {...restProps}>
    {@render children()}
  </button>
{:else}
  <span class={classes} {...restProps}>{@render children()}</span>
{/if}
