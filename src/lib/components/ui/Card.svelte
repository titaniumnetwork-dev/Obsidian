<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cn, tv } from "tailwind-variants";

  let {
    class: className,
    size,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> & { size?: "default" | "sm" } = $props();

  const card = tv({
    base: "flex flex-col rounded-xl border border-border text-sm bg-card",
    variants: {
      size: {
        default: "p-6 gap-6",
        sm: "p-4 gap-4",
      },
    },
    defaultVariants: {
      size: "default",
    },
  });
</script>

<div class={cn(card({ size }), className)} {...restProps}>
  {@render children?.()}
</div>
