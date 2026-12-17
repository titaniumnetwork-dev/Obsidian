<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";

  let {
    title,
    description,
    actions,
    children,
    layout = "row",
    class: className,
    ...restProps
  }: Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
    title: Snippet;
    description?: Snippet;
    actions?: Snippet;
    children?: Snippet;
    layout?: "row" | "inline" | "wide" | "stacked";
  } = $props();
</script>

<div
  data-layout={layout}
  class={cn(
    "group/row p-4 flex flex-col gap-3 first:rounded-t-xl last:rounded-b-xl data-[flash=true]:animate-setting-flash data-[layout=inline]:flex-row data-[layout=inline]:items-center data-[layout=inline]:justify-between data-[layout=inline]:gap-4 data-[layout=row]:md:flex-row data-[layout=row]:md:items-center data-[layout=row]:md:justify-between data-[layout=row]:md:gap-8 data-[layout=wide]:md:flex-row data-[layout=wide]:md:items-start data-[layout=wide]:md:justify-between data-[layout=wide]:md:gap-8",
    className,
  )}
  {...restProps}
>
  <div
    class="min-w-0 flex flex-col gap-0.5 group-data-[layout=wide]/row:md:w-72 group-data-[layout=wide]/row:md:shrink-0"
  >
    <p class="font-medium">{@render title()}</p>
    {#if description}
      <p class="text-muted">{@render description()}</p>
    {/if}
    {#if actions}
      <div class="mt-3 flex flex-col items-start gap-3">
        {@render actions()}
      </div>
    {/if}
  </div>
  {#if children}
    <div
      class="min-w-0 flex flex-wrap items-center gap-2 group-data-[layout=row]/row:md:justify-end group-data-[layout=row]/row:md:shrink-0 group-data-[layout=inline]/row:shrink-0 group-data-[layout=wide]/row:md:flex-1 group-data-[layout=wide]/row:md:justify-end group-data-[layout=stacked]/row:flex-col group-data-[layout=stacked]/row:items-stretch"
    >
      {@render children()}
    </div>
  {/if}
</div>
