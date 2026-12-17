<script>
  import { Check } from "#lib/components/icons";
  import { twMerge } from "tailwind-merge";

  let {
    class: className,
    checked = $bindable(false),
    children,
    ...restProps
  } = $props();
</script>

<label
  class={twMerge(
    "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm cursor-pointer transition-colors hover:bg-secondary select-none",
    className,
  )}
>
  <span class="relative flex items-center justify-center shrink-0">
    <input
      type="checkbox"
      class="peer size-4 cursor-pointer appearance-none rounded border border-input checked:border-primary checked:bg-primary transition-colors"
      bind:checked
      {...restProps}
    />
    <Check
      size="12"
      class="absolute hidden peer-checked:block text-primary-foreground pointer-events-none"
    />
  </span>
  {@render children?.()}
</label>
