import { storedLocale } from "#lib/i18n.svelte.ts";

interface EmulatorJSInstance {
  getBaseFileName(): string;
  storage: {
    states: {
      get(key: string): Promise<Uint8Array | undefined>;
      put(key: string, state: Uint8Array): Promise<void>;
    };
  };
  gameManager: { loadState(state: Uint8Array): void; getState(): Uint8Array };
  displayMessage(message: string): void;
  localization(text: string): string;
  changeSettingOption(option: string, value: string): void;
  paused?: boolean;
  pause?(): void;
  play?(): void;
}

declare global {
  interface Window {
    EJS_emulator?: EmulatorJSInstance;
    EJS_pathtodata?: string;
    EJS_player?: string;
    EJS_gameName?: string;
    EJS_gameUrl?: string | File;
    EJS_core?: string;
    EJS_startOnLoaded?: boolean;
    EJS_threads?: boolean;
    EJS_volume?: number;
    EJS_language?: string;
    EJS_defaultOptions?: Record<string, string>;
    EJS_onGameStart?: () => void;
  }
}

export interface EmulatorJSOptions {
  player: string;
  core: string;
  gameName: string;
  gameUrl: string | File;
}

async function loadSave() {
  const emulator = window.EJS_emulator;
  if (!emulator) return;
  const state = await emulator.storage.states.get(
    emulator.getBaseFileName() + ".state",
  );
  if (state) emulator.gameManager.loadState(state);
}

export function startEmulatorJS({
  player,
  core,
  gameName,
  gameUrl,
}: EmulatorJSOptions) {
  const threads = Boolean(window.SharedArrayBuffer);
  if (!threads) {
    console.warn(
      "Threads are disabled as SharedArrayBuffer is not available. Threads requires two headers to be set when sending you html page. See https://stackoverflow.com/a/68630724",
    );
  }

  window.EJS_pathtodata = "/rt/e/";
  window.EJS_player = player;
  window.EJS_gameName = gameName;
  window.EJS_gameUrl = gameUrl;
  window.EJS_core = core;
  window.EJS_startOnLoaded = true;
  window.EJS_threads = threads;
  window.EJS_volume = 1;
  window.EJS_language = storedLocale();
  window.EJS_defaultOptions = { "save-state-location": "browser" };
  window.EJS_onGameStart = () => void loadSave();

  const script = document.createElement("script");
  script.src = "/rt/e/loader.js";
  document.body.appendChild(script);
}
