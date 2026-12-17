<script lang="ts" generics="T extends string">
  import type { HTMLAttributes } from "svelte/elements";
  import Button from "./Button.svelte";
  import { cn } from "tailwind-variants";

  interface Option {
    value: T;
    label?: string;
    disabled?: boolean;
  }

  let {
    options,
    value,
    onchange,
    class: className,
    ...restProps
  }: Omit<HTMLAttributes<HTMLDivElement>, "onchange"> & {
    options: Option[];
    value: T;
    onchange?: (value: T) => void;
  } = $props();
</script>

<div
  role="group"
  class={cn("flex flex-wrap gap-1.5", className)}
  {...restProps}
>
  {#each options as option (option.value)}
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-pressed={value === option.value}
      disabled={option.disabled}
      onclick={() => onchange?.(option.value)}
    >
      {option.label ?? option.value}
    </Button>
  {/each}
</div>
