<script lang="ts">
  import Obfuscate from "#lib/components/Obfuscate.svelte";

  import type { Snippet } from "svelte";

  let {
    title,
    subtitle,
    children,
  }: { title: string; subtitle?: string; children?: Snippet } = $props();
</script>

<div class="flex items-center justify-between gap-3 px-4 min-h-9">
  <h2 class="flex items-baseline gap-2 min-w-0 text-lg font-semibold">
    <span class="truncate"><Obfuscate text={title} /></span>
    {#if subtitle}
      <span class="text-sm font-normal text-muted truncate">
        <Obfuscate text={subtitle} />
      </span>
    {/if}
  </h2>
  {#if children}
    <div class="flex items-center gap-1 shrink-0">
      {@render children()}
    </div>
  {/if}
</div>
