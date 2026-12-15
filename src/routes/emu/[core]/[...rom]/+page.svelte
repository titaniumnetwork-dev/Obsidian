<script>
  import { resolveCoreId } from "#lib/routes.js";
  import "#lib/style/layout.css";
  import { onMount } from "svelte";

  let { data } = $props();

  let enableThreads = false;

  function loadSave() {
    EJS_emulator.storage.states
      .get(EJS_emulator.getBaseFileName() + ".state")
      .then((t) => {
        if (t) EJS_emulator.gameManager.loadState(t);
      });
  }

  async function run(url) {
    if (window.SharedArrayBuffer) {
      enableThreads = true;
    } else {
      console.warn(
        "Threads are disabled as SharedArrayBuffer is not available. Threads requires two headers to be set when sending you html page. See https://stackoverflow.com/a/68630724",
      );
    }

    const parts = url.split(".");

    const script = document.createElement("script");

    window.EJS_pathtodata = "/rt/e/";
    window.EJS_player = "#rt-host";
    window.EJS_gameName = parts.shift();
    window.EJS_gameUrl = "/" + url;
    window.EJS_core = resolveCoreId(data.core);
    window.EJS_startOnLoaded = true;
    window.EJS_threads = enableThreads;
    window.EJS_volume = 1;
    window.EJS_defaultOptions = {
      "save-state-location": "browser",
    };
    window.EJS_onGameStart = function () {
      loadSave();
    };

    script.src = "/rt/e/loader.js";
    document.body.appendChild(script);
  }

  onMount(() => {
    const style = document.createElement("style");
    style.textContent =
      ".ejs_loading_text,.ejs_context_menu,.ejs_menu_bar{display:none!important}";
    document.head.appendChild(style);
    run(data.rom);
    return () => {
      style.remove();
    };
  });
</script>

<div class="h-full w-full" id="rt-host"></div>
