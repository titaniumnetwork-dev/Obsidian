<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { cn, tv } from "tailwind-variants";

  let {
    class: className,
    size,
    width,
    value = $bindable(""),
    disabled,
    ...restProps
  }: Omit<HTMLInputAttributes, "size" | "width"> & {
    size?: "default" | "sm";
    width?: "default" | "fixed";
  } = $props();

  const input = tv({
    base: "bg-input/30 text-sm transition-colors disabled:opacity-50 border border-input outline-none focus-visible:border-muted/40 focus-visible:bg-input/45 rounded-lg w-full placeholder:text-muted px-2.5",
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

<input
  bind:value
  class={cn(input({ size, width }), className)}
  {disabled}
  {...restProps}
/>
