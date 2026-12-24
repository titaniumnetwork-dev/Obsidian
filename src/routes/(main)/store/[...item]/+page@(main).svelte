<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import LibraryItem from "#lib/components/LibraryItem.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import { onMount } from "svelte";

  let { data } = $props();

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
