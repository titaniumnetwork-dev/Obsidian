<script lang="ts">
  import type { HTMLTextareaAttributes } from "svelte/elements";
  import { cn, tv } from "tailwind-variants";

  let {
    class: className,
    width,
    disabled,
    value = $bindable(""),
    ...restProps
  }: HTMLTextareaAttributes & { width?: "default" | "fixed" } = $props();

  const textarea = tv({
    base: "bg-input/30 text-sm transition-colors disabled:opacity-50 border border-input outline-none focus-visible:border-muted/40 focus-visible:bg-input/45 rounded-lg w-full placeholder:text-muted py-2 px-2.5 shrink-0 min-h-16 field-sizing-content resize-none",
    variants: {
      width: {
        default: "w-full",
        fixed: "w-full sm:w-96",
      },
    },
    defaultVariants: {
      width: "default",
    },
  });
</script>

<textarea
  bind:value
  spellcheck="false"
  class={cn(textarea({ width }), className)}
  {disabled}
  {...restProps}></textarea>
