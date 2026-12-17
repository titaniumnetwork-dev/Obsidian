<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { storeItemUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { goto } from "$app/navigation";
  import { untrack } from "svelte";

  let { data } = $props();

  untrack(() => {
    if (data.currentData && !storage.installed.includes(data.currentData.id)) {
      goto(storeItemUrl(data.currentData.id));
    }
  });
</script>

<Head
  seoTitle={data.currentData?.title}
  description={data.currentData?.description}
  canonicalPath={data.currentData
    ? storeItemUrl(data.currentData.id)
    : undefined}
/>

{#if data.currentData}
  <LibraryItem game={data.currentData} />
{:else}
  <Offline />
{/if}
