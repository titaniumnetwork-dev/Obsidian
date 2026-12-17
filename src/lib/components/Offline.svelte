<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { WifiOff } from "#lib/components/icons/index.ts";
  import type { Snippet } from "svelte";
  import Obfuscate from "./Obfuscate.svelte";
  import { cn } from "tailwind-variants";

  let {
    class: className,
    title,
    description,
    children,
  }: {
    class?: string;
    title?: string;
    description?: string;
    children?: Snippet;
  } = $props();
</script>

<div
  class={cn(
    "flex flex-col gap-4 h-full w-full justify-center items-center px-4 py-8",
    className,
  )}
>
  <div class="flex flex-col gap-2 max-w-sm items-center">
    <WifiOff class="mb-2" size="32" />
    <p class="text-base font-medium text-center">
      <Obfuscate text={title ?? t("offline.title")} />
    </p>
    <p class="text-muted text-sm text-center text-balance">
      <Obfuscate text={description ?? t("offline.description")} />
    </p>
  </div>
  {#if children}
    {@render children()}
  {/if}
</div>
