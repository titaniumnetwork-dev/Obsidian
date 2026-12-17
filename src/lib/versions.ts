import type { CatalogItem, GameVersion, VersionEntry } from "#lib/types.ts";

function normalizeEntry(
  entry: VersionEntry | string | null | undefined,
  game: CatalogItem,
  fallbackKey = "",
): GameVersion | null {
  if (typeof entry === "string") {
    const key = entry || fallbackKey;
    return {
      key,
      assetVer: key,
      label: key,
      description: "",
      recommended: false,
      default: false,
      path: game.path,
      rom: game.rom,
      type: game.type,
      emulator: game.emulator,
    };
  }

  if (!entry || typeof entry !== "object") return null;

  const assetVer = String(
    entry.version ||
      entry.internalVersion ||
      entry.id ||
      entry.name ||
      entry.title ||
      entry.label ||
      fallbackKey ||
      "",
  );

  const key = String(
    entry.id ||
      entry.version ||
      entry.internalVersion ||
      entry.name ||
      entry.title ||
      entry.label ||
      fallbackKey ||
      "",
  );

  const label = String(
    entry.title ||
      entry.name ||
      entry.label ||
      entry.version ||
      entry.id ||
      fallbackKey ||
      "",
  );

  if (!key || !assetVer) return null;

  return {
    key,
    assetVer,
    label,
    description: entry.description ? String(entry.description) : "",
    recommended: Boolean(entry.recommended),
    default: Boolean(entry.default),
    path: entry.path || game.path,
    rom: entry.rom || game.rom,
    type: entry.type || game.type,
    emulator: entry.emulator || game.emulator,
  };
}

export function getGameVersions(
  game: CatalogItem | null | undefined,
): GameVersion[] {
  if (!game?.versions) return [];

  if (Array.isArray(game.versions)) {
    return game.versions
      .map((entry, index) => normalizeEntry(entry, game, String(index + 1)))
      .filter((entry): entry is GameVersion => entry !== null);
  }

  if (typeof game.versions === "object") {
    return Object.entries(game.versions)
      .map(([mapKey, entry]) => normalizeEntry(entry, game, mapKey))
      .filter((entry): entry is GameVersion => entry !== null);
  }

  return [];
}

export function findGameVersion(
  game: CatalogItem | null | undefined,
  requestedKey: string | null | undefined,
): GameVersion | null {
  if (!requestedKey) return null;
  const versions = getGameVersions(game);
  return (
    versions.find(
      (item) =>
        item.key === requestedKey ||
        item.assetVer === requestedKey ||
        item.label === requestedKey,
    ) || null
  );
}

export function resolveGameVersion(
  game: CatalogItem | null | undefined,
  requestedKey?: string | null,
): GameVersion | null {
  if (!game) return null;

  const versions = getGameVersions(game);
  if (versions.length > 0) {
    return (
      findGameVersion(game, requestedKey) ||
      versions.find((item) => item.default || item.recommended) ||
      versions[0]
    );
  }

  const assetVer = game.version || game.internalVersion || "";
  return {
    key: assetVer,
    assetVer,
    label: game.version || "",
    description: "",
    recommended: false,
    default: false,
    path: game.path,
    rom: game.rom,
    type: game.type,
    emulator: game.emulator,
  };
}
