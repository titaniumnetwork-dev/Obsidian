<script>
  import { Check, Eye, Plus } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { libraryItemUrl, storeItemUrl } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";

  let { item, class: className = "" } = $props();
</script>

<div class={"flex gap-2 " + className}>
  {#if storage.installed.includes(item.id)}
    <Button href={libraryItemUrl(item.id)} class="rounded-full px-4">
      <Check size="16" />
      <span><Obfuscate text="View in Library" /></span>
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
      <span><Obfuscate text="Add to Library" /></span>
    </Button>
    <Button
      variant="secondary"
      href={storeItemUrl(item.id)}
      class="rounded-full px-4 hover:bg-[color-mix(in_oklab,var(--color-secondary),var(--color-foreground)_12%)]"
    >
      <Eye size="16" />
      <span><Obfuscate text="View" /></span>
    </Button>
  {/if}
</div>
