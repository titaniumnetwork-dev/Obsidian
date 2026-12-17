<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { libraryItemUrl } from "#lib/routes.ts";
  import { storage } from "#lib/storage.svelte.ts";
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
  <LibraryItem game={data.currentData} />
{:else}
  <Offline />
{/if}
