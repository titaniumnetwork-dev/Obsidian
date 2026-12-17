<script lang="ts">
  import type { Snippet } from "svelte";
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";
  import { cn, tv, type VariantProps } from "tailwind-variants";

  let {
    class: className,
    variant,
    size,
    href = undefined,
    disabled,
    children,
    ...restProps
  }: ButtonProps = $props();

  const button = tv({
    base: "rounded-lg flex gap-1.5 items-center cursor-pointer text-sm transition-colors disabled:opacity-50 disabled:cursor-default",
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        outline:
          "bg-input/30 border border-input hover:not-disabled:not-selected:bg-secondary data-[active=true]:bg-secondary selected:bg-primary selected:text-primary-foreground selected:border-primary",
        secondary: "bg-secondary",
        overlay:
          "bg-card border border-input hover:not-disabled:bg-secondary data-[active=true]:bg-secondary",
        ghost: "hover:not-disabled:bg-secondary",
        link: "hover:not-disabled:bg-secondary",
      },
      size: {
        default: "h-9 px-2.5",
        sm: "h-8 px-2.5",
        icon: "size-9 justify-center",
        "icon-sm": "size-8 justify-center",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  });

  type ButtonVariants = VariantProps<typeof button>;

  type ButtonProps = ButtonVariants &
    HTMLButtonAttributes &
    HTMLAnchorAttributes & {
      children?: Snippet;
    };
</script>

{#if href}
  <a
    class={cn(button({ variant, size }), className)}
    href={disabled ? undefined : href}
    aria-disabled={disabled || undefined}
    {...restProps}
  >
    {@render children?.()}
  </a>
{:else}
  <button
    class={cn(button({ variant, size }), className)}
    {disabled}
    {...restProps}
  >
    {@render children?.()}
  </button>
{/if}
