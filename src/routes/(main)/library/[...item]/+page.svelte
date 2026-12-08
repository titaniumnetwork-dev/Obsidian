<script>
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";
  import { untrack } from "svelte";

  let { data } = $props();

  untrack(() => {
    if (data.currentData && !storage.installed.includes(data.currentData.id)) {
      goto("/store/" + data.currentData.id);
    }
  });
</script>

<Head title={data.currentData?.title ?? "Offline"} />

{#if data.currentData}
  <LibraryItem {data} />
{:else}
  <Offline />
{/if}
