<script lang="ts" module>
  export interface UsageItem {
    label: string;
    bytes: number;
    note: string;
    hidden?: boolean;
    state?: "busy" | "ready" | "pending";
  }
</script>

<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { Check, LoaderCircle } from "#lib/components/icons/index.ts";
  import { formatBytes } from "#lib/formatUtils.ts";

  let { items }: { items: UsageItem[] } = $props();

  const total = $derived(
    items.reduce((sum, item) => sum + (item.bytes || 0), 0),
  );

  const shades = ["bg-primary", "bg-primary/55", "bg-primary/25"];

  function share(bytes: number) {
    if (!total || !bytes) return 0;
    return Math.max(2, (bytes / total) * 100);
  }
</script>

<div class="p-4 flex flex-col gap-4">
  <div class="flex items-baseline gap-2 flex-wrap">
    <p class="text-2xl font-semibold tabular-nums">{formatBytes(total)}</p>
    <p class="text-muted">{t("storage.savedOnDevice")}</p>
  </div>

  <div
    class="h-2 w-full rounded-full bg-secondary overflow-hidden flex gap-0.5"
    role="img"
    aria-label={t("storage.storageUsedByDownloadsArt")}
  >
    {#each items as item, i (item.label)}
      {#if item.bytes > 0}
        <div
          class="h-full {shades[i]} transition-[width] duration-500"
          style="width: {share(item.bytes)}%"
        ></div>
      {/if}
    {/each}
  </div>

  <ul class="grid gap-3 sm:grid-cols-3">
    {#each items as item, i (item.label)}
      <li class="flex gap-2.5 min-w-0 {item.hidden ? 'opacity-0' : ''}">
        <span class="mt-1.5 size-2 rounded-full shrink-0 {shades[i]}"></span>
        <div class="min-w-0">
          <p class="font-medium">{item.label}</p>
          <p class="text-muted tabular-nums">{formatBytes(item.bytes || 0)}</p>
          <p class="text-muted flex items-center gap-1.5 truncate">
            {#if item.state === "busy"}
              <LoaderCircle size="12" class="animate-spin shrink-0" />
            {:else if item.state === "ready"}
              <Check size="12" class="shrink-0 text-primary" />
            {/if}
            <span class="truncate">{item.note}</span>
          </p>
        </div>
      </li>
    {/each}
  </ul>
</div>
