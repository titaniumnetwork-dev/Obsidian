<script>
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { storeItemUrl } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";
  import { untrack } from "svelte";

  let { data } = $props();

  untrack(() => {
    if (data.currentData && !storage.installed.includes(data.currentData.id)) {
      goto(storeItemUrl(data.currentData.id));
    }
  });
</script>

<Head />

{#if data.currentData}
  <LibraryItem {data} />
{:else}
  <Offline />
{/if}
