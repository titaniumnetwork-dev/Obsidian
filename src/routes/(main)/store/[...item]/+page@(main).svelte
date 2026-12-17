<script>
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { libraryItemUrl } from "#lib/routes.js";
  import { storage } from "#lib/storage.svelte.js";
  import { goto } from "$app/navigation";
  import { onMount, untrack } from "svelte";

  let { data } = $props();

  untrack(() => {
    if (data.currentData && storage.installed.includes(data.currentData.id)) {
      goto(libraryItemUrl(data.currentData.id));
    }
  });

  let online = $state(true);

  onMount(() => {
    online = navigator.onLine;
  });
</script>

<svelte:window bind:online />

<Head
  seoTitle={data.currentData?.title}
  description={data.currentData?.description}
/>

{#if online && data.currentData}
  <LibraryItem {data} />
{:else}
  <Offline />
{/if}
