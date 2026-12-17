<script>
  import { twMerge } from "tailwind-merge";
  import Button from "./Button.svelte";

  let { options, value, onchange, class: className, ...restProps } = $props();
</script>

<div
  role="group"
  class={twMerge("flex flex-wrap gap-1.5", className)}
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
