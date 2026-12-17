<script lang="ts">
  import "#lib/style/layout.css";
  import { startEmulatorJS } from "#lib/emulatorjs.ts";
  import { onMount } from "svelte";

  onMount(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type !== "run") return;
      const file: File = e.data.file;
      startEmulatorJS({
        player: "#game",
        core: e.data.core,
        gameName: file.name.split(".").shift() ?? file.name,
        gameUrl: file,
      });
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  });
</script>

<div class="h-full w-full" id="game"></div>
