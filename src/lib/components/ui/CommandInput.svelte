<script lang="ts">
  import { Search, X } from "#lib/components/icons/index.ts";
  import { t } from "#lib/i18n.svelte.ts";
  import { tick, type Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { cn } from "tailwind-variants";
  import Button from "./Button.svelte";
  import { getCommand } from "./context.ts";

  let {
    class: className,
    value = $bindable(""),
    placeholder,
    hint,
    ...restProps
  }: HTMLInputAttributes & { hint?: Snippet } = $props();
  const ctx = getCommand();

  let input = $state<HTMLInputElement | null>(null);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      ctx.updateSelection((ctx.selectedIndex ?? 0) + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      ctx.updateSelection((ctx.selectedIndex ?? 0) - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      ctx.triggerActive(e);
    }
  }

  function clear() {
    value = "";
    input?.focus();
  }

  $effect(() => {
    value;
    tick().then(() => ctx.updateSelection(0));
  });
</script>

<div
  class={cn(
    "flex items-center gap-2 h-11 px-3 border-b border-input shrink-0",
    className,
  )}
>
  <Search class="text-muted shrink-0" size="16" />
  <input
    bind:this={input}
    bind:value
    onkeydown={handleKeydown}
    type="text"
    autocomplete="off"
    autocorrect="off"
    autocapitalize="off"
    spellcheck="false"
    enterkeyhint="go"
    class="flex-1 min-w-0 h-full bg-transparent outline-none text-base sm:text-sm placeholder:text-muted"
    {placeholder}
    {...restProps}
  />
  {#if value.length > 0}
    <Button
      variant="ghost"
      size="icon-sm"
      class="-mr-2 size-7 text-muted shrink-0"
      aria-label={t("common.clear")}
      onclick={clear}
    >
      <X size="16" />
    </Button>
  {:else if hint}
    <div
      class="flex items-center gap-0.5 text-muted shrink-0 pointer-events-none pointer-coarse:hidden"
    >
      {@render hint()}
    </div>
  {/if}
</div>
