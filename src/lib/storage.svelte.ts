import { tags as catalogTagOrder } from "#lib/tags.ts";
import { canonicalPath, launchItemUrl } from "#lib/routes.ts";
import { DEFAULT_OVERLAY_SHORTCUT } from "#lib/shortcut.ts";
import {
  findGameVersion,
  getGameVersions,
  resolveGameVersion,
} from "#lib/versions.ts";
import {
  cacheItemArt,
  HOME_ART_FILES,
  syncArtCache,
  uncacheItemArt,
} from "./artCache.ts";
import { carousel, featured } from "./featured.ts";
import { removedThemes } from "./themes.ts";
import type { Shortcut } from "#lib/shortcut.ts";
import type {
  CatalogItem,
  Collections,
  DownloadMeta,
  DownloadedVersions,
  GameVersion,
  GamepadBind,
  GamepadTrigger,
  Keybind,
  PlayTimeEntry,
  Porters,
} from "#lib/types.ts";

const LEGACY_ECHO_THEME = atob("M2toMA==");
export const AUTO_THEME = "Automatic";
const darkScheme = "(prefers-color-scheme: dark)";

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function sanitizeBindMap<T>(map: unknown): Record<string, T[]> {
  if (!map || typeof map !== "object") return {};
  const binds = map as Record<string, T[]>;
  for (const id in binds) {
    if (!Array.isArray(binds[id])) binds[id] = [];
  }
  return binds;
}

function normalizeDownloaded(raw: unknown): Record<string, DownloadedVersions> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, DownloadedVersions> = {};
  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== "object") continue;
    const legacy = entry as Partial<DownloadMeta>;
    if (
      typeof legacy.fileCount === "number" ||
      typeof legacy.downloadedAt === "number" ||
      typeof legacy.size === "number" ||
      typeof legacy.version === "string"
    ) {
      const vKey = legacy.versionKey || legacy.version || "default";
      result[id] = {
        [vKey]: {
          ...legacy,
          versionKey: vKey,
        },
      };
      continue;
    }
    const versions: DownloadedVersions = {};
    for (const [vKey, meta] of Object.entries(
      entry as Record<string, Partial<DownloadMeta>>,
    )) {
      if (meta && typeof meta === "object") {
        versions[vKey] = {
          ...meta,
          versionKey: meta.versionKey || vKey,
        };
      }
    }
    if (Object.keys(versions).length > 0) {
      result[id] = versions;
    }
  }
  return result;
}

export type Settings = {
  sidebarCollapsed: boolean;
  sidebarSort: string;
  sidebarCollapseButton: boolean;
  sidebarSearchButton: boolean;
  sidebarRandomButton: boolean;
  sortBy: string;
  maskTitle: string;
  maskIcon: string;
  autoMask: boolean;
  panicKey: string;
  panicURL: string;
  aspect: string;
  closePrevention: boolean;
  customCSS: string;
  cards: string;
  libraryFavoritesFirst: boolean;
  overlay: "default" | "compact" | "overlay";
  overlayShortcut: Shortcut;
  launch: "newTab" | "currentTab";
  libraryMode: boolean;
  keepAwake: boolean;
  ads: boolean;
  discordPresence: boolean;
  language: string;
};

export interface ActiveSession {
  win?: Window | null;
  tabID?: string;
  initialPath?: string;
  time?: number;
  lastTick?: number;
  startTime?: number;
  intervalId?: ReturnType<typeof setInterval>;
}

export type BindType = "all" | "keyboard" | "controller";

type StorageMessage =
  | { type: "updateSetting"; settingKey: keyof Settings; value: unknown }
  | { type: "setKeybind"; ID: string; entry: Keybind }
  | { type: "removeKeybind"; ID: string; bindId: string }
  | { type: "setGamepadBind"; ID: string; entry: GamepadBind }
  | { type: "removeGamepadBind"; ID: string; bindId: string }
  | { type: "clearGameKeybinds"; ID: string; bindType: BindType }
  | { type: "updateTheme"; theme: string }
  | { type: "updateRounding"; rounding: string }
  | { type: "addFavorite" | "removeFavorite"; ID: string }
  | { type: "install" | "uninstall" | "deleteActive"; ID: string }
  | { type: "resumeActiveRequest"; ID: string; tabID: string }
  | { type: "addHiddenTheme"; theme: string }
  | { type: "updatePlaytime"; ID: string; start: number; end: number }
  | { type: "setLibraryModeDismissed" }
  | {
      type: "setDownloaded";
      ID: string;
      versionKey: string;
      meta: DownloadMeta;
    }
  | { type: "removeDownloaded"; ID: string; versionKey: string | null }
  | { type: "setGameVersion"; ID: string; versionKey: string }
  | { type: "clearGameVersion"; ID: string };

class StorageManager {
  tabID = typeof window === "undefined" ? "" : crypto.randomUUID();
  active = $state<Record<string, ActiveSession>>({});
  installed = $state<string[]>([]);
  library = $state<CatalogItem[]>([]);
  catalog = $state<CatalogItem[]>([]);
  collections = $state<Collections>({});
  porters = $state<Porters>({});
  tags = $state<string[]>([]);
  keybinds = $state<Record<string, Keybind[]>>({});
  gamepadBinds = $state<Record<string, GamepadBind[]>>({});
  theme = $state(AUTO_THEME);
  prefersDark = $state(true);
  rounding = $state("Default");
  hiddenThemes = $state<string[]>([]);
  settings = $state<Settings>({
    sidebarCollapsed: false,
    sidebarSort: "alphabetical",
    sidebarCollapseButton: true,
    sidebarSearchButton: true,
    sidebarRandomButton: false,
    sortBy: "alphabetical",
    maskTitle: "",
    maskIcon: "",
    autoMask: false,
    panicKey: "",
    panicURL: "",
    aspect: "",
    closePrevention: false,
    customCSS: "",
    cards: "default",
    libraryFavoritesFirst: false,
    overlay: "default",
    overlayShortcut: DEFAULT_OVERLAY_SHORTCUT,
    launch: "newTab",
    libraryMode: false,
    keepAwake: false,
    ads: true,
    discordPresence: true,
    language: "auto",
  });
  favorites = $state<string[]>([]);
  downloaded = $state<Record<string, DownloadedVersions>>({});
  selectedVersions = $state<Record<string, string>>({});
  downloadCanceler: ((id: string) => void) | null = null;
  versionPickerOpener: ((game: CatalogItem) => void) | null = null;
  storageChannel: BroadcastChannel | null = null;
  isLoaded = $state(false);
  artSynced = false;
  artPending = $state(false);
  artSyncing = $state(false);
  artRevision = $state(0);
  artSyncListenerAttached = false;
  playTime = $state<Record<string, PlayTimeEntry>>({});
  libraryModeDismissed = $state(false);

  constructor() {
    if (
      typeof window !== "undefined" &&
      typeof BroadcastChannel !== "undefined"
    ) {
      this.storageChannel = new BroadcastChannel("storage-sync");
      this.storageChannel.onmessage = ({
        data: msg,
      }: MessageEvent<StorageMessage>) => {
        switch (msg.type) {
          case "updateSetting":
            this.updateSetting(
              msg.settingKey,
              msg.value as Settings[typeof msg.settingKey],
              false,
            );
            break;
          case "setKeybind": {
            const { id, from, to, toKeyCode, toKey } = msg.entry;
            this.setKeybind(msg.ID, from, to, toKeyCode, toKey, id, false);
            break;
          }
          case "removeKeybind":
            this.removeKeybind(msg.ID, msg.bindId, false);
            break;
          case "setGamepadBind": {
            const { id, trigger, to, toKeyCode, toKey } = msg.entry;
            this.setGamepadBind(
              msg.ID,
              trigger,
              to,
              toKeyCode,
              toKey,
              id,
              false,
            );
            break;
          }
          case "removeGamepadBind":
            this.removeGamepadBind(msg.ID, msg.bindId, false);
            break;
          case "clearGameKeybinds":
            this.clearGameKeybinds(msg.ID, msg.bindType, false);
            break;
          case "updateTheme":
            this.updateTheme(msg.theme, false);
            break;
          case "updateRounding":
            this.updateRounding(msg.rounding, false);
            break;
          case "addFavorite":
            this.addFavorite(msg.ID, false);
            break;
          case "removeFavorite":
            this.removeFavorite(msg.ID, false);
            break;
          case "install":
            this.install(msg.ID, false);
            break;
          case "uninstall":
            this.uninstall(msg.ID, false);
            break;
          case "deleteActive":
            this.quitActive(msg.ID, false);
            break;
          case "resumeActiveRequest":
            if (msg.tabID === this.tabID) this.resumeActive(msg.ID, false);
            break;
          case "addHiddenTheme":
            this.addHiddenTheme(msg.theme, false);
            break;
          case "updatePlaytime":
            this.updatePlayTime(msg.ID, msg.start, msg.end, false);
            break;
          case "setLibraryModeDismissed":
            this.setLibraryModeDismissed(true, false);
            break;
          case "setDownloaded":
            this.setDownloaded(msg.ID, msg.versionKey, msg.meta, false);
            break;
          case "removeDownloaded":
            this.removeDownloaded(msg.ID, msg.versionKey, false);
            break;
          case "setGameVersion":
            this.setGameVersion(msg.ID, msg.versionKey, false);
            break;
          case "clearGameVersion":
            this.clearGameVersion(msg.ID, false);
            break;
        }
      };
    }
  }

  broadcast(share: boolean, payload: StorageMessage) {
    if (share) this.storageChannel?.postMessage($state.snapshot(payload));
  }

  getHomeArtIds() {
    const recentIds =
      this.catalog.length > 0
        ? this.catalog
            .toSorted((a, b) => b.dateAdded - a.dateAdded)
            .slice(0, 10)
            .map((item) => item.id)
        : readJSON<string[]>("obsidian:home-art-ids", []);

    if (this.catalog.length > 0 && typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "obsidian:home-art-ids",
          JSON.stringify(recentIds),
        );
      } catch {}
    }

    return [...new Set([...carousel, ...featured, ...recentIds])];
  }

  syncArt() {
    if (
      this.artSynced ||
      typeof navigator === "undefined" ||
      !navigator.onLine ||
      this.catalog.length === 0
    ) {
      return;
    }

    this.artSynced = true;
    this.artPending = true;
    const onDownloadStart = (): void => {
      this.artSyncing = true;
    };

    const tasks = [
      syncArtCache(
        "library-assets",
        this.installed,
        undefined,
        onDownloadStart,
      ),
    ];
    const homeArtIds = this.getHomeArtIds();

    if (homeArtIds.length > 0) {
      tasks.push(
        syncArtCache(
          "home-assets",
          homeArtIds,
          HOME_ART_FILES,
          onDownloadStart,
        ),
      );
    }

    Promise.allSettled(tasks).finally(() => {
      this.artPending = false;
      this.artSyncing = false;
      this.artRevision += 1;
    });
  }

  async loadStorage(
    catalogData: CatalogItem[],
    collectionsData?: Collections,
    portersData?: Porters,
  ) {
    this.tags = catalogTagOrder;
    if (collectionsData) this.collections = collectionsData;
    if (portersData) this.porters = portersData;

    const storedTheme = localStorage.getItem("theme");
    if (storedTheme) {
      this.theme = storedTheme === LEGACY_ECHO_THEME ? "echo" : storedTheme;
      if (removedThemes.includes(storedTheme)) this.theme = "Dark";
      if (this.theme !== storedTheme) {
        localStorage.setItem("theme", this.theme);
      }
    }
    const scheme = window.matchMedia(darkScheme);
    this.prefersDark = scheme.matches;
    scheme.addEventListener("change", (e: MediaQueryListEvent) => {
      this.prefersDark = e.matches;
      document.documentElement.dataset.theme = this.resolvedTheme;
    });
    document.documentElement.dataset.theme = this.resolvedTheme;

    this.rounding = localStorage.getItem("rounding") || "Default";
    document.documentElement.dataset.rounding = this.rounding;

    this.keybinds = sanitizeBindMap<Keybind>(readJSON("keybinds", {}));
    this.gamepadBinds = sanitizeBindMap<GamepadBind>(
      readJSON("gamepadBinds", {}),
    );
    const storedHiddenThemes = readJSON<string[]>("hiddenThemes", []);
    if (
      Array.isArray(storedHiddenThemes) &&
      storedHiddenThemes.includes(LEGACY_ECHO_THEME)
    ) {
      this.hiddenThemes = [
        ...new Set(
          storedHiddenThemes.map((item) =>
            item === LEGACY_ECHO_THEME ? "echo" : item,
          ),
        ),
      ];
      localStorage.setItem("hiddenThemes", JSON.stringify(this.hiddenThemes));
    } else {
      this.hiddenThemes = storedHiddenThemes;
    }
    this.playTime = readJSON<Record<string, PlayTimeEntry>>("playTime", {});
    this.installed = readJSON<string[]>("installed", []);
    this.favorites = readJSON<string[]>("favorites", []);
    this.downloaded = normalizeDownloaded(readJSON("downloaded", {}));
    this.selectedVersions = readJSON<Record<string, string>>(
      "selectedVersions",
      {},
    );
    this.reconcileDownloaded();

    const installed = new Set(this.installed);
    this.catalog = catalogData.filter(
      (item) => !item.hidden || installed.has(item.id),
    );
    this.refreshLibrary();

    this.settings = {
      ...this.settings,
      ...readJSON<Partial<Settings>>("settings", {}),
    };
    if (typeof this.settings.customCSS !== "string") {
      this.settings.customCSS = "";
    }
    localStorage.setItem("settings", JSON.stringify(this.settings));

    const dismissed = localStorage.getItem("libraryModeDismissed");
    this.libraryModeDismissed = dismissed === "true";

    if (typeof navigator !== "undefined" && navigator.onLine) {
      this.syncArt();
    } else if (typeof window !== "undefined" && !this.artSyncListenerAttached) {
      this.artSyncListenerAttached = true;
      window.addEventListener(
        "online",
        () => {
          this.artSyncListenerAttached = false;
          this.syncArt();
        },
        { once: true },
      );
    }

    this.isLoaded = true;

    const currentPath = canonicalPath(window.location.pathname);
    if (
      currentPath.startsWith("/launch/") &&
      this.settings.launch === "currentTab"
    ) {
      const id = currentPath.split("/launch/")[1]?.split("/")[0];
      if (id) this.startPlayTimeTicker(id, Date.now());
    }
  }

  isInstalled(ID: string) {
    const installed = this.isLoaded
      ? this.installed
      : readJSON<string[]>("installed", []);
    return installed.includes(ID);
  }

  libraryModeEnabled() {
    const settings = this.isLoaded
      ? this.settings
      : readJSON<Partial<Settings>>("settings", {});
    return settings.libraryMode === true;
  }

  refreshLibrary() {
    const installed = new Set(this.installed);
    this.library = this.catalog.filter((item) => installed.has(item.id));
  }

  startPlayTimeTicker(ID: string, now: number) {
    this.active[ID] = {
      ...this.active[ID],
      lastTick: now,
      startTime: now,
      intervalId: setInterval(() => {
        if (this.active[ID]) {
          const tickNow = Date.now();
          this.updatePlayTime(ID, this.active[ID].lastTick ?? tickNow, tickNow);
          this.active[ID].lastTick = tickNow;
        }
      }, 1000),
    };
  }

  updateSetting<K extends keyof Settings>(
    settingKey: K,
    value: Settings[K],
    share = true,
  ) {
    this.settings = { ...this.settings, [settingKey]: value };
    localStorage.setItem("settings", JSON.stringify(this.settings));
    this.broadcast(share, { type: "updateSetting", settingKey, value });
  }

  setKeybind(
    ID: string,
    from: string,
    to: string,
    toKeyCode: number,
    toKey = "",
    bindId: string | null = null,
    share = true,
  ) {
    this.keybinds[ID] ??= [];
    const list = this.keybinds[ID];
    const idx = list.findIndex(
      (b) => b.id === bindId || (!bindId && b.from === from),
    );
    const entry: Keybind = {
      id: idx >= 0 ? list[idx].id : bindId || crypto.randomUUID(),
      from,
      to,
      toKeyCode,
      toKey,
    };

    if (idx >= 0) list[idx] = entry;
    else list.push(entry);

    localStorage.setItem("keybinds", JSON.stringify(this.keybinds));
    this.broadcast(share, { type: "setKeybind", ID, entry });
  }

  removeKeybind(ID: string, bindId: string, share = true) {
    if (!Array.isArray(this.keybinds[ID])) return;
    this.keybinds[ID] = this.keybinds[ID].filter((b) => b.id !== bindId);
    localStorage.setItem("keybinds", JSON.stringify(this.keybinds));
    this.broadcast(share, { type: "removeKeybind", ID, bindId });
  }

  setGamepadBind(
    ID: string,
    trigger: GamepadTrigger,
    to: string,
    toKeyCode: number,
    toKey = "",
    bindId: string | null = null,
    share = true,
  ) {
    this.gamepadBinds[ID] ??= [];
    const list = this.gamepadBinds[ID];
    const idx = list.findIndex((b) => b.id === bindId);
    const entry: GamepadBind = {
      id: idx >= 0 ? list[idx].id : bindId || crypto.randomUUID(),
      trigger,
      to,
      toKeyCode,
      toKey,
    };

    if (idx >= 0) list[idx] = entry;
    else list.push(entry);

    localStorage.setItem("gamepadBinds", JSON.stringify(this.gamepadBinds));
    this.broadcast(share, { type: "setGamepadBind", ID, entry });
  }

  removeGamepadBind(ID: string, bindId: string, share = true) {
    if (!Array.isArray(this.gamepadBinds[ID])) return;
    this.gamepadBinds[ID] = this.gamepadBinds[ID].filter(
      (b) => b.id !== bindId,
    );
    localStorage.setItem("gamepadBinds", JSON.stringify(this.gamepadBinds));
    this.broadcast(share, { type: "removeGamepadBind", ID, bindId });
  }

  clearGameKeybinds(ID: string, bindType: BindType = "all", share = true) {
    if (bindType === "all" || bindType === "keyboard") {
      this.keybinds[ID] = [];
      localStorage.setItem("keybinds", JSON.stringify(this.keybinds));
    }
    if (bindType === "all" || bindType === "controller") {
      this.gamepadBinds[ID] = [];
      localStorage.setItem("gamepadBinds", JSON.stringify(this.gamepadBinds));
    }
    this.broadcast(share, { type: "clearGameKeybinds", ID, bindType });
  }

  executeThemeSwap(theme: string, share: boolean) {
    const normalizedTheme = theme === LEGACY_ECHO_THEME ? "echo" : theme;
    this.theme = normalizedTheme;
    document.documentElement.dataset.theme = this.resolvedTheme;
    localStorage.setItem("theme", normalizedTheme);
    this.broadcast(share, { type: "updateTheme", theme: normalizedTheme });
  }

  get resolvedTheme() {
    if (this.theme !== AUTO_THEME) return this.theme;
    return this.prefersDark ? "Dark" : "Light";
  }

  updateTheme(theme: string, share = true) {
    const normalizedTheme = theme === LEGACY_ECHO_THEME ? "echo" : theme;
    if (normalizedTheme === this.theme) return;

    if (!document.startViewTransition) {
      this.executeThemeSwap(normalizedTheme, share);
      return;
    }
    document.startViewTransition(() =>
      this.executeThemeSwap(normalizedTheme, share),
    );
  }

  executeRoundingSwap(rounding: string, share: boolean) {
    this.rounding = rounding;
    document.documentElement.dataset.rounding = rounding;
    localStorage.setItem("rounding", rounding);
    this.broadcast(share, { type: "updateRounding", rounding });
  }

  updateRounding(rounding: string, share = true) {
    this.executeRoundingSwap(rounding, share);
  }

  addFavorite(ID: string, share = true) {
    if (this.favorites.includes(ID)) return;
    this.favorites.push(ID);
    localStorage.setItem("favorites", JSON.stringify(this.favorites));
    this.broadcast(share, { type: "addFavorite", ID });
  }

  removeFavorite(ID: string, share = true) {
    this.favorites = this.favorites.filter((item) => item !== ID);
    localStorage.setItem("favorites", JSON.stringify(this.favorites));
    this.broadcast(share, { type: "removeFavorite", ID });
  }

  install(ID: string, share = true) {
    if (this.installed.includes(ID)) return;
    this.installed.push(ID);
    localStorage.setItem("installed", JSON.stringify(this.installed));
    this.refreshLibrary();
    cacheItemArt(ID).finally(() => {
      this.artRevision += 1;
    });
    this.broadcast(share, { type: "install", ID });
  }

  uninstall(ID: string, share = true) {
    if (this.active[ID]) this.quitActive(ID);
    this.installed = this.installed.filter((item) => item !== ID);
    localStorage.setItem("installed", JSON.stringify(this.installed));
    this.refreshLibrary();

    if (this.keybinds[ID]) {
      delete this.keybinds[ID];
      localStorage.setItem("keybinds", JSON.stringify(this.keybinds));
    }
    if (this.gamepadBinds[ID]) {
      delete this.gamepadBinds[ID];
      localStorage.setItem("gamepadBinds", JSON.stringify(this.gamepadBinds));
    }
    if (this.favorites.includes(ID)) {
      this.removeFavorite(ID, false);
    }

    this.downloadCanceler?.(ID);
    this.removeDownloaded(ID, null, false);
    this.clearGameVersion(ID, false);
    if (typeof caches !== "undefined") {
      caches.delete(`game-${ID}`).catch(() => {});
    }

    uncacheItemArt(ID).finally(() => {
      this.artRevision += 1;
    });

    this.broadcast(share, { type: "uninstall", ID });
  }

  registerDownloadCanceler(fn: (id: string) => void) {
    this.downloadCanceler = fn;
  }

  registerVersionPicker(fn: ((game: CatalogItem) => void) | null) {
    this.versionPickerOpener = fn;
  }

  setGameVersion(ID: string, versionKey: string, share = true) {
    this.selectedVersions = {
      ...this.selectedVersions,
      [ID]: versionKey,
    };
    localStorage.setItem(
      "selectedVersions",
      JSON.stringify(this.selectedVersions),
    );
    this.broadcast(share, { type: "setGameVersion", ID, versionKey });
  }

  clearGameVersion(ID: string, share = true) {
    if (!this.selectedVersions[ID]) return;
    const next = { ...this.selectedVersions };
    delete next[ID];
    this.selectedVersions = next;
    localStorage.setItem(
      "selectedVersions",
      JSON.stringify(this.selectedVersions),
    );
    this.broadcast(share, { type: "clearGameVersion", ID });
  }

  async reconcileDownloaded() {
    if (typeof caches === "undefined") return;
    const ids = Object.keys(this.downloaded);
    if (ids.length === 0) return;

    const checks = await Promise.all(
      ids.map(async (id) => {
        const cacheName = `game-${id}`;
        if (!(await caches.has(cacheName))) return [id, null] as const;
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        const paths = requests.map((req) => {
          const pathname = new URL(req.url).pathname;
          try {
            return decodeURIComponent(pathname);
          } catch {
            return pathname;
          }
        });
        return [id, paths] as const;
      }),
    );

    const next = { ...this.downloaded };
    let changed = false;
    for (const [id, paths] of checks) {
      if (!paths || paths.length === 0) {
        delete next[id];
        changed = true;
        continue;
      }
      const versions = { ...(next[id] || {}) };
      for (const [vKey, meta] of Object.entries(versions)) {
        const ver = meta?.version;
        if (!ver) continue;
        const segment = `/${id}/${ver}/`;
        if (!paths.some((path) => path.includes(segment))) {
          delete versions[vKey];
          changed = true;
        }
      }
      if (Object.keys(versions).length === 0) {
        delete next[id];
        changed = true;
      } else {
        next[id] = versions;
      }
    }

    if (changed) {
      this.downloaded = next;
      localStorage.setItem("downloaded", JSON.stringify(this.downloaded));
    }
  }

  setDownloaded(
    ID: string,
    versionKey: string | null,
    meta: Partial<DownloadMeta>,
    share = true,
  ) {
    const vKey = versionKey || meta?.versionKey || meta?.version || "default";
    const entry: DownloadMeta = {
      ...meta,
      versionKey: vKey,
    };
    this.downloaded = {
      ...this.downloaded,
      [ID]: {
        ...(this.downloaded[ID] || {}),
        [vKey]: entry,
      },
    };
    localStorage.setItem("downloaded", JSON.stringify(this.downloaded));
    this.broadcast(share, {
      type: "setDownloaded",
      ID,
      versionKey: vKey,
      meta: entry,
    });
  }

  removeDownloaded(ID: string, versionKey: string | null = null, share = true) {
    if (!this.downloaded[ID]) return;
    const next = { ...this.downloaded };
    if (versionKey) {
      const versions = { ...next[ID] };
      if (!versions[versionKey]) return;
      delete versions[versionKey];
      if (Object.keys(versions).length === 0) {
        delete next[ID];
      } else {
        next[ID] = versions;
      }
    } else {
      delete next[ID];
    }
    this.downloaded = next;
    localStorage.setItem("downloaded", JSON.stringify(this.downloaded));
    this.broadcast(share, { type: "removeDownloaded", ID, versionKey });
  }

  setActive(ID: string, versionKey: string | null = null) {
    const game = this.catalog.find((item) => item.id === ID);
    const versions = game ? getGameVersions(game) : [];

    let launchPath = launchItemUrl(ID);

    if (game && versions.length > 0) {
      let chosen: GameVersion | null = null;
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
      const downloadedMap = this.downloaded[ID] || {};
      const downloadedEntries = Object.values(downloadedMap);

      if (isOffline && downloadedEntries.length > 0) {
        if (versionKey && downloadedMap[versionKey]) {
          chosen = findGameVersion(game, versionKey);
        } else if (
          this.selectedVersions[ID] &&
          downloadedMap[this.selectedVersions[ID]]
        ) {
          chosen = findGameVersion(game, this.selectedVersions[ID]);
        } else if (downloadedEntries.length === 1) {
          chosen = findGameVersion(
            game,
            downloadedEntries[0].versionKey || downloadedEntries[0].version,
          );
        } else if (this.versionPickerOpener) {
          this.versionPickerOpener(game);
          return;
        }
      } else {
        chosen = versionKey ? findGameVersion(game, versionKey) : null;
        if (!chosen && this.selectedVersions[ID]) {
          chosen = findGameVersion(game, this.selectedVersions[ID]);
        }

        if (!chosen && !isOffline && this.versionPickerOpener) {
          this.versionPickerOpener(game);
          return;
        }
      }

      chosen = chosen || resolveGameVersion(game);
      if (chosen?.key) {
        launchPath = launchItemUrl(ID, chosen.key);
      }
    }

    const now = Date.now();
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    const { width, height } = window.screen;
    const launchMode = this.settings.launch === "newTab" ? "_blank" : "_self";

    this.active[ID] = {
      win: window.open(
        launchPath,
        launchMode,
        standalone ? `width=${width},height=${height},left=0,top=0` : undefined,
      ),
      tabID: this.tabID,
      initialPath: launchPath.split("?")[0],
      time: now,
    };

    this.updatePlayTime(ID, now, now);
    this.startPlayTimeTicker(ID, now);
  }

  resumeActive(ID: string, share = false) {
    const entry = this.active[ID];
    entry?.win?.focus();
    if (entry?.tabID) {
      this.broadcast(share, {
        type: "resumeActiveRequest",
        ID,
        tabID: entry.tabID,
      });
    }
  }

  quitActive(ID: string, share = false) {
    const entry = this.active[ID];
    if (entry) {
      clearInterval(entry.intervalId);
      if (this.settings.launch === "newTab") entry.win?.close();
      const now = Date.now();
      this.updatePlayTime(ID, entry.lastTick ?? now, now);
      delete this.active[ID];
    }
    this.broadcast(share, { type: "deleteActive", ID });
  }

  addHiddenTheme(theme: string, share = true) {
    if (this.hiddenThemes.includes(theme)) return;
    this.hiddenThemes.push(theme);
    localStorage.setItem("hiddenThemes", JSON.stringify(this.hiddenThemes));
    this.broadcast(share, { type: "addHiddenTheme", theme });
  }

  updatePlayTime(ID: string, start: number, end: number, share = true) {
    const existingTime = this.playTime[ID]?.playTime || 0;
    this.playTime[ID] = {
      playTime: existingTime + (end - start),
      lastPlayed: end,
    };
    localStorage.setItem("playTime", JSON.stringify(this.playTime));
    this.broadcast(share, { type: "updatePlaytime", ID, start, end });
  }

  setLibraryModeDismissed(dismissed: boolean, share = true) {
    this.libraryModeDismissed = dismissed;
    localStorage.setItem("libraryModeDismissed", String(dismissed));
    this.broadcast(share, { type: "setLibraryModeDismissed" });
  }
}

export const storage = new StorageManager();
