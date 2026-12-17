import { OFFLINE_STATUS_KEY } from "#lib/offlineStatus.js";
import { storage } from "#lib/storage.svelte.js";
import { refreshAll } from "$app/navigation";

const LIBRARY_KEYS = [
  "installed",
  "playTime",
  "favorites",
  "selectedVersions",
  "rememberVersionChoice",
];

const SETTINGS_KEYS = ["settings", "theme", "rounding", "hiddenThemes"];

const DATA_KEYS = [...LIBRARY_KEYS, ...SETTINGS_KEYS];

const CACHE_META_KEYS = [
  "downloaded",
  "obsidian:missing-art",
  "obsidian:home-art-ids",
  OFFLINE_STATUS_KEY,
];

const GAME_DATA_EXCLUDE_KEYS = [...DATA_KEYS, ...CACHE_META_KEYS];

const LOCAL_STORAGE_ONLY = {
  localStorage: true,
  cookies: false,
  idb: false,
  opfs: false,
  cache: false,
  sessionStorage: false,
};

let libsPromise = null;

function loadLibs() {
  if (import.meta.env.SSR) return Promise.resolve(null);
  libsPromise ??= Promise.all([
    import("#lib/cbor-x"),
    import("#lib/little-export.js"),
  ])
    .then(([cborMod, exportMod]) => ({
      CBOR: cborMod.default,
      LittleExport: exportMod.default,
    }))
    .catch((err) => {
      libsPromise = null;
      throw err;
    });
  return libsPromise;
}

async function runImport(file, options, reload) {
  const libs = await loadLibs();
  if (!libs) return;

  await libs.LittleExport.importData({
    source: file,
    download: true,
    encoder: new libs.CBOR.Encoder(),
    ...options,
  });

  if (reload) {
    await storage.loadStorage(storage.catalog);
    await refreshAll();
  }
}

async function runExport(fileName, options) {
  const libs = await loadLibs();
  if (!libs) return;

  await libs.LittleExport.exportData({
    fileName,
    decoder: new libs.CBOR.Decoder(),
    ...options,
  });
}

export const backupParts = [
  {
    id: "library",
    label: "Library",
    description: "Installed, favorites, and play time",
  },
  { id: "settings", label: "Settings", description: "Preferences and themes" },
  { id: "saves", label: "Save data", description: "Save files and progress" },
];

function partOptions(parts) {
  const keys = [
    ...(parts.includes("library") ? LIBRARY_KEYS : []),
    ...(parts.includes("settings") ? SETTINGS_KEYS : []),
  ];

  if (!parts.includes("saves")) {
    return { ...LOCAL_STORAGE_ONLY, include: { localStorage: keys } };
  }

  const skipped = DATA_KEYS.filter((key) => !keys.includes(key));
  return {
    cache: false,
    exclude: { localStorage: [...CACHE_META_KEYS, ...skipped] },
  };
}

export function exportBackup(parts) {
  if (parts.length === 0) return;
  return runExport("Obsidian Backup", partOptions(parts));
}

export function importBackup(file, parts) {
  if (parts.length === 0) return;
  const reload = parts.includes("library") || parts.includes("settings");
  return runImport(file, partOptions(parts), reload);
}
