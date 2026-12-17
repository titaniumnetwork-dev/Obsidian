<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cn, tv } from "tailwind-variants";

  let {
    class: className,
    size,
    width,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> & {
    size?: "default" | "sm";
    width?: "default" | "fixed";
  } = $props();

  const inputGroup = tv({
    base: "bg-input/30 text-sm transition-colors border border-input outline-none focus-within:border-muted/40 focus-within:bg-input/45 rounded-lg w-full placeholder:text-muted flex items-center",
    variants: {
      size: {
        default: "h-9",
        sm: "h-8",
      },
      width: {
        default: "w-full",
        fixed: "w-full sm:w-96",
      },
    },
    defaultVariants: {
      size: "default",
      width: "default",
    },
  });
</script>

<div class={cn(inputGroup({ size, width }), className)} {...restProps}>
  {@render children?.()}
</div>
