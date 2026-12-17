import { getTagId } from "#lib/tags.ts";

const CORES = [
  "a2600",
  "a5200",
  "a7800",
  "jaguar",
  "lynx",
  "coleco",
  "gb",
  "gba",
  "gbc",
  "segaMD",
  "fbneo",
  "neocd",
  "ngp",
  "n64",
  "nds",
  "nes",
  "pce",
  "psx",
  "psp",
  "saturn",
  "snes",
  "vb",
  "ws",
  "atari5200",
  "arcade",
  "segaMS",
  "segaGG",
  "segaCD",
  "sega32x",
  "sega",
  "mame",
  "pcfx",
  "3do",
  "atari7800",
  "atari2600",
  "segaSaturn",
  "amiga",
  "c64",
  "c128",
  "pet",
  "plus4",
  "vic20",
  "dos",
];

export function getCoreId(core: string) {
  const index = CORES.indexOf(core);
  return index >= 0 ? `c${index}` : core;
}

export function resolveCoreId(coreOrId: string) {
  if (!/^c\d+$/.test(coreOrId)) return coreOrId;
  return CORES[Number(coreOrId.slice(1))] ?? coreOrId;
}

export const ROUTES = {
  storeFlash: "/store/archive",
  storeRetro: "/store/classic",
  emulation: "/runtimes",
  launchPrefix: "/view",
  emuPrefix: "/run",
  flashPrefix: "/embed",
  tagPrefix: "/store/t",
};

const EXACT: Record<string, string> = {
  "/store/archive": "/store/flash",
  "/store/classic": "/store/retro",
  "/runtimes": "/emulation",
  "/view": "/launch",
};

const PREFIXES: [string, string][] = [
  ["/view/", "/launch/"],
  ["/run/", "/emu/"],
  ["/embed/", "/flash/"],
  ["/runtimes/", "/emulation/"],
  ["/store/t/", "/store/tag/"],
];

export function reroutePath(pathname: string): string | undefined {
  if (!pathname) return undefined;

  const trimmed =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  if (EXACT[trimmed]) {
    return EXACT[trimmed];
  }

  for (const [alias, target] of PREFIXES) {
    if (pathname.startsWith(alias)) {
      return target + pathname.slice(alias.length);
    }
  }
}

export function canonicalPath(pathname: string) {
  return reroutePath(pathname) || pathname;
}

export function storeItemUrl(id: string) {
  return `/store/${id}`;
}

export function libraryItemUrl(id: string) {
  return `/library/${id}`;
}

export function itemRouteUrl(id: string, installed: boolean) {
  return installed ? libraryItemUrl(id) : storeItemUrl(id);
}

export function collectionUrl(id: string) {
  return `/store/collection/${id}`;
}

export function tagUrl(tag: string) {
  return `${ROUTES.tagPrefix}/${getTagId(tag)}`;
}

export function launchItemUrl(id: string, versionKey: string | null = null) {
  const base = `${ROUTES.launchPrefix}/${id}`;
  return versionKey
    ? `${base}?version=${encodeURIComponent(versionKey)}`
    : base;
}

export function emuItemUrl(id: string) {
  return `${ROUTES.emulation}/${encodeURIComponent(id)}`;
}

export function emuPlayerUrl(core: string, romPath: string) {
  const suffix = romPath.startsWith("/") ? romPath : `/${romPath}`;
  return `${ROUTES.emuPrefix}/${encodeURIComponent(getCoreId(core))}${suffix}`;
}

export function flashPlayerUrl(swfPath: string) {
  const suffix = swfPath.startsWith("/") ? swfPath : `/${swfPath}`;
  return `${ROUTES.flashPrefix}${suffix}`;
}
