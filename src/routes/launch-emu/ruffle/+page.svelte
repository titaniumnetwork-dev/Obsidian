<script lang="ts">
  import "#lib/style/layout.css";
  import { mountRuffle } from "#lib/ruffle.ts";
  import { onMount } from "svelte";

  let container: HTMLDivElement;

  onMount(() => {
    let unmount: (() => void) | undefined;
    let objectUrl: string | undefined;

    function cleanup() {
      unmount?.();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      unmount = objectUrl = undefined;
    }

    function handleMessage(e: MessageEvent) {
      if (e.data?.type !== "run") return;
      cleanup();
      objectUrl = URL.createObjectURL(e.data.file);
      unmount = mountRuffle(container, objectUrl);
    }

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      cleanup();
    };
  });
</script>

<div
  bind:this={container}
  class="flex h-full w-full items-center justify-center bg-black [&_ruffle-player]:h-full [&_ruffle-player]:w-full"
></div>
