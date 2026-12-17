export type GameType = "HTML" | "Flash" | "Emulation";

export interface VersionEntry {
  id?: string;
  version?: string;
  internalVersion?: string;
  name?: string;
  title?: string;
  label?: string;
  description?: string;
  recommended?: boolean;
  default?: boolean;
  path?: string;
  rom?: string;
  type?: GameType;
  emulator?: string;
}

export interface CatalogItem {
  id: string;
  title: string;
  developer?: string;
  porter?: string;
  description?: string;
  type: GameType;
  tags: string[];
  internalVersion?: string;
  version?: string;
  path?: string;
  rom?: string;
  emulator?: string;
  dateAdded: number;
  hidden?: boolean;
  versions?: (VersionEntry | string)[] | Record<string, VersionEntry | string>;
}

export interface GameVersion {
  key: string;
  assetVer: string;
  label: string;
  description: string;
  recommended: boolean;
  default: boolean;
  path?: string;
  rom?: string;
  type?: GameType;
  emulator?: string;
}

export interface CollectionData {
  title: string;
  items?: string[];
}

export type Collections = Record<string, CollectionData>;

export interface ResolvedCollection {
  id: string;
  title: string;
  items: CatalogItem[];
}

export interface Porter {
  name?: string;
}

export type Porters = Record<string, Porter>;

export interface PlayTimeEntry {
  playTime: number;
  lastPlayed: number;
}

export interface Keybind {
  id: string;
  from: string;
  to: string;
  toKeyCode: number;
  toKey: string;
}

export interface GamepadAxis {
  index: number;
  direction: number;
}

export interface GamepadTrigger {
  buttons?: number[];
  axes?: GamepadAxis[];
}

export interface GamepadBind {
  id: string;
  trigger: GamepadTrigger;
  to: string;
  toKeyCode: number;
  toKey: string;
}

export interface DownloadMeta {
  versionKey: string;
  version?: string;
  fileCount?: number;
  size?: number;
  downloadedAt?: number;
}

export type DownloadedVersions = Record<string, DownloadMeta>;
