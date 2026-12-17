<script lang="ts">
  import type { HTMLDialogAttributes } from "svelte/elements";
  import { cn, tv } from "tailwind-variants";
  import { getCommand } from "./context.ts";

  let {
    class: className,
    children,
    onclose,
    onclick,
    ...restProps
  }: HTMLDialogAttributes = $props();

  const ctx = getCommand();

  const command = tv({
    base: "top-1/3 mx-auto w-full max-w-[calc(100vw-2rem)] sm:max-w-md bg-card p-2 open:flex rounded-xl border border-input outline-none text-foreground flex-col gap-1 transition-all duration-200 transition-discrete opacity-0 scale-95 open:opacity-100 open:scale-100 starting:open:opacity-0 starting:open:scale-95 backdrop:transition-all backdrop:duration-200 backdrop:transition-discrete backdrop:bg-transparent backdrop:backdrop-blur-none open:backdrop:bg-black/10 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-transparent starting:open:backdrop:backdrop-blur-none pointer-events-auto",
  });

  function handleDialogClick(
    e: MouseEvent & { currentTarget: EventTarget & HTMLDialogElement },
  ) {
    if (ctx.dialogElement) {
      const rect = ctx.dialogElement.getBoundingClientRect();
      const isOutside =
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom;

      if (isOutside) {
        ctx.close();
      }
    }

    onclick?.(e);
  }
</script>

<dialog
  bind:this={ctx.dialogElement}
  class={cn(command(), className)}
  onclick={handleDialogClick}
  {onclose}
  {...restProps}
>
  {@render children?.()}
</dialog>
