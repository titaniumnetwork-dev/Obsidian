<script lang="ts">
  import "#lib/style/layout.css";
  import { startEmulatorJS } from "#lib/emulatorjs.ts";
  import { resolveCoreId } from "#lib/routes.ts";
  import { onMount } from "svelte";

  let { data } = $props();

  onMount(() => {
    const style = document.createElement("style");
    style.textContent =
      ".ejs_loading_text,.ejs_context_menu,.ejs_menu_bar{display:none!important}";
    document.head.appendChild(style);
    startEmulatorJS({
      player: "#rt-host",
      core: resolveCoreId(data.core),
      gameName: data.rom.split(".").shift() ?? data.rom,
      gameUrl: "/" + data.rom,
    });
    return () => style.remove();
  });
</script>

<div class="h-full w-full" id="rt-host"></div>
