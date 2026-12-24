<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { storeItemUrl } from "#lib/routes.ts";

  let { data } = $props();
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
