<script lang="ts">
  import "#lib/style/layout.css";
  import { mountRuffle } from "#lib/ruffle.ts";

  let { data } = $props();

  let container: HTMLDivElement;

  $effect(() =>
    mountRuffle(container, window.location.origin + "/" + data.swf),
  );
</script>

<div
  bind:this={container}
  class="flex h-full w-full items-center justify-center bg-black [&_ruffle-player]:h-full [&_ruffle-player]:w-full"
></div>
