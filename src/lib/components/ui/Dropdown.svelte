<script>
  import { twMerge } from "tailwind-merge";

  let {
    trigger,
    children,
    align = "start",
    class: className,
    menuClass,
  } = $props();

  let node;

  function close() {
    node?.removeAttribute("open");
  }

  function handleWindowClick(event) {
    if (node && !node.contains(event.target)) close();
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && node?.open) {
      close();
      node.querySelector("summary")?.focus();
    }
  }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleKeydown} />

<details
  bind:this={node}
  class={twMerge(
    "relative shrink-0 h-9 rounded-lg border border-input bg-input/30 open:bg-secondary transition-colors",
    className,
  )}
>
  <summary
    class="flex items-center justify-center gap-1.5 h-full min-w-[2.125rem] px-[0.5625rem] text-sm cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden"
  >
    {@render trigger()}
  </summary>
  <div
    class={twMerge(
      "absolute z-20 mt-2 min-w-full w-max max-w-[calc(100vw-2rem)] max-h-72 overflow-y-auto flex flex-col p-1 rounded-lg border border-input bg-card shadow-lg",
      align === "end" ? "right-0" : "left-0",
      menuClass,
    )}
  >
    {@render children(close)}
  </div>
</details>
