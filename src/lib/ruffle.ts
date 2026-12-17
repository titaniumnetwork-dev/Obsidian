interface RufflePlayerElement extends HTMLElement {
  load(url: string): Promise<void>;
}

interface RuffleSource {
  createPlayer(): RufflePlayerElement;
}

interface RuffleGlobal {
  config?: Record<string, unknown>;
  newest?: () => RuffleSource;
}

declare global {
  interface Window {
    RufflePlayer?: RuffleGlobal;
  }
}

const SCRIPT_SRC = "/rt/r/ruffle.js";

let loading: Promise<RuffleSource> | undefined;

function loadRuffle(): Promise<RuffleSource> {
  window.RufflePlayer ??= {};
  window.RufflePlayer.config = {
    publicPath: "/rt/r/",
    autoplay: "on",
    splashScreen: false,
    unmuteOverlay: "hidden",
    letterbox: "on",
    contextMenu: "off",
  };

  const ready = window.RufflePlayer.newest?.();
  if (ready) return Promise.resolve(ready);

  loading ??= new Promise((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${SCRIPT_SRC}"]`,
    );
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      document.head.appendChild(script);
    }
    script.addEventListener(
      "load",
      () => {
        const source = window.RufflePlayer?.newest?.();
        if (source) resolve(source);
        else reject(new Error("Ruffle failed to load"));
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => {
        loading = undefined;
        reject(new Error("Ruffle failed to load"));
      },
      { once: true },
    );
  });
  return loading;
}

export function mountRuffle(container: HTMLElement, url: string): () => void {
  let player: RufflePlayerElement | undefined;
  let cancelled = false;

  loadRuffle()
    .then((ruffle) => {
      if (cancelled) return;
      player = ruffle.createPlayer();
      container.replaceChildren(player);
      return player.load(url);
    })
    .catch((error: unknown) => console.error(error));

  return () => {
    cancelled = true;
    player?.remove();
    player = undefined;
  };
}
