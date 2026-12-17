<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { Check, Eye, Plus } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { libraryItemUrl, storeItemUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { goto } from "$app/navigation";

  import type { CatalogItem } from "#lib/types.ts";

  let { item, class: className = "" }: { item: CatalogItem; class?: string } =
    $props();
</script>

<div class={"flex gap-2 " + className}>
  {#if storage.installed.includes(item.id)}
    <Button href={libraryItemUrl(item.id)} class="rounded-full px-4">
      <Check size="16" />
      <span><Obfuscate text={t("store.viewInLibrary")} /></span>
    </Button>
  {:else}
    <Button
      onclick={(e) => {
        e.preventDefault();
        storage.install(item.id);
        goto(libraryItemUrl(item.id));
      }}
      class="rounded-full px-4"
    >
      <Plus size="16" />
      <span><Obfuscate text={t("common.addToLibrary")} /></span>
    </Button>
    <Button
      variant="secondary"
      href={storeItemUrl(item.id)}
      class="rounded-full px-4 hover:bg-[color-mix(in_oklab,var(--color-secondary),var(--color-foreground)_12%)]"
    >
      <Eye size="16" />
      <span><Obfuscate text={t("common.view")} /></span>
    </Button>
  {/if}
</div>
