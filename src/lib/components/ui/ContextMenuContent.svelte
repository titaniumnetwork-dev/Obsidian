<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { tick, type Snippet } from "svelte";
  import { getContextMenu } from "./context.ts";

  let { children }: { children?: Snippet } = $props();
  const ctx = getContextMenu();
  let menuEl = $state<HTMLDivElement | null>(null);

  function preventScroll(e: Event) {
    e.preventDefault();
  }
  function preventKeyScroll(e: KeyboardEvent) {
    const scrollKeys = [" ", "PageUp", "PageDown", "Home", "End"];
    if (scrollKeys.includes(e.key)) {
      e.preventDefault();
    }
  }

  function lockScroll() {
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", preventKeyScroll, { passive: false });
  }

  function unlockScroll() {
    window.removeEventListener("wheel", preventScroll);
    window.removeEventListener("touchmove", preventScroll);
    window.removeEventListener("keydown", preventKeyScroll);
  }

  $effect(() => {
    if (ctx.isOpen) {
      lockScroll();
      tick().then(() => {
        if (menuEl) {
          const rect = menuEl.getBoundingClientRect();
          const rawX =
            ctx.x + rect.width > window.innerWidth ? ctx.x - rect.width : ctx.x;
          const rawY =
            ctx.y + rect.height > window.innerHeight
              ? ctx.y - rect.height
              : ctx.y;
          const newX = Math.max(
            8,
            Math.min(rawX, window.innerWidth - rect.width - 8),
          );
          const newY = Math.max(
            8,
            Math.min(rawY, window.innerHeight - rect.height - 8),
          );
          ctx.updatePosition(newX, newY);
          menuEl.focus();
        }
      });
    } else {
      unlockScroll();
    }
    return () => unlockScroll();
  });

  function handleOutsideInteraction(e: MouseEvent) {
    const target = e.target as HTMLElement | null;
    if (
      ctx.isOpen &&
      menuEl &&
      !menuEl.contains(target) &&
      target?.tagName !== "DIALOG"
    ) {
      ctx.close();
    }
  }
</script>

<svelte:window
  onclickcapture={handleOutsideInteraction}
  onclick={handleOutsideInteraction}
  oncontextmenu={handleOutsideInteraction}
  onresize={ctx.close}
  onkeydown={(e) => e.key === "Escape" && ctx.close()}
/>

<div
  role="menu"
  aria-orientation="vertical"
  aria-label={t("ui.contextMenu")}
  inert={!ctx.isOpen}
  bind:this={menuEl}
  class="fixed z-50 min-w-36 overflow-y-auto bg-card border border-input rounded-lg shadow-md p-1 flex flex-col
         {ctx.isOpen
    ? 'opacity-100 pointer-events-auto animate-menu-in'
    : 'opacity-0 pointer-events-none'}"
  style="top: {ctx.y}px; left: {ctx.x}px;"
  oncontextmenu={(e) => e.preventDefault()}
  tabindex="-1"
>
  {@render children?.()}
</div>
