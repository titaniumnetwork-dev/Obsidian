import { t, type MessageKey } from "#lib/i18n.svelte.ts";
import { isMobileApp } from "#lib/mobileApp.ts";

type Page = "general" | "storage" | "appearance" | "sidebar" | "cloaking";

const entries: [
  Page,
  MessageKey | null,
  MessageKey,
  string,
  string,
  boolean?,
][] = [
  [
    "general",
    "settings.general.behavior",
    "settings.general.language",
    "language",
    "language translate locale",
  ],
  [
    "general",
    "settings.general.behavior",
    "settings.general.libraryMode",
    "library-mode",
    "library mode home page",
  ],
  [
    "general",
    "settings.general.behavior",
    "settings.general.keepScreenAwake",
    "keep-screen-awake",
    "keep screen awake sleep dim lock wake",
  ],
  [
    "general",
    "settings.general.behavior",
    "settings.general.launchMode",
    "launch-mode",
    "launch mode new tab current tab proxy",
  ],
  [
    "general",
    "settings.general.playing",
    "settings.general.aspectRatio",
    "aspect-ratio",
    "aspect ratio size",
  ],
  [
    "general",
    "settings.general.playing",
    "settings.general.gameControls",
    "game-controls",
    "game controls toolbar compact overlay",
    true,
  ],
  [
    "general",
    "settings.general.playing",
    "settings.general.overlayShortcut",
    "overlay-shortcut",
    "overlay shortcut keybind hotkey shift tab",
  ],
  [
    "general",
    null,
    "settings.general.discordRichPresence",
    "discord",
    "discord rich presence status activity",
  ],
  [
    "storage",
    "common.offline",
    "settings.storage.offlineStorage",
    "offline",
    "offline storage cache space usage",
  ],
  [
    "storage",
    "common.downloads",
    "common.downloads",
    "downloads",
    "downloads offline remove",
  ],
  [
    "storage",
    "settings.storage.backups",
    "settings.storage.backups",
    "backups",
    "backups export import transfer",
  ],
  [
    "appearance",
    "settings.appearance.look",
    "settings.appearance.themes",
    "themes",
    "themes dark light color",
  ],
  [
    "appearance",
    "settings.appearance.look",
    "settings.appearance.rounding",
    "rounding",
    "rounding corners radius",
  ],
  [
    "appearance",
    "common.library",
    "settings.appearance.cards",
    "cards",
    "cards compact showcase",
  ],
  [
    "appearance",
    "common.library",
    "settings.appearance.favoritesOnTop",
    "favorites-on-top",
    "favorites on top pinned",
  ],
  [
    "appearance",
    "settings.appearance.advanced",
    "settings.appearance.customCss",
    "custom-css",
    "custom css style",
  ],
  [
    "sidebar",
    "settings.sidebar.layout",
    "settings.sidebar.collapsed",
    "collapsed",
    "collapsed compact sidebar",
    true,
  ],
  [
    "sidebar",
    "settings.sidebar.layout",
    "settings.sidebar.sort",
    "sidebar-sort",
    "sort order",
    true,
  ],
  [
    "sidebar",
    "settings.sidebar.toolbar",
    "settings.sidebar.collapseButton",
    "sidebarCollapseButton",
    "collapse button",
    true,
  ],
  [
    "sidebar",
    "settings.sidebar.toolbar",
    "settings.sidebar.searchButton",
    "sidebarSearchButton",
    "search button",
    true,
  ],
  [
    "sidebar",
    "settings.sidebar.toolbar",
    "settings.sidebar.randomButton",
    "sidebarRandomButton",
    "random button dice",
    true,
  ],
  [
    "cloaking",
    "settings.cloaking.tab",
    "settings.cloaking.tabMask",
    "tab-mask",
    "tab mask title icon disguise",
    true,
  ],
  [
    "cloaking",
    "settings.cloaking.tab",
    "settings.cloaking.customTabMask",
    "custom-mask",
    "custom tab mask title icon",
    true,
  ],
  [
    "cloaking",
    "settings.cloaking.tab",
    "settings.cloaking.autoMask",
    "auto-mask",
    "auto mask",
    true,
  ],
  [
    "cloaking",
    "settings.cloaking.protection",
    "settings.cloaking.panicKey",
    "panic-key",
    "panic key redirect escape",
    true,
  ],
  [
    "cloaking",
    "settings.cloaking.protection",
    "settings.cloaking.closePrevention",
    "close-prevention",
    "close prevention",
    true,
  ],
  [
    "cloaking",
    "settings.cloaking.protection",
    "settings.cloaking.aboutBlankCloak",
    "about-blank-cloak",
    "about:blank cloak",
    true,
  ],
];

export interface SettingsEntry {
  page: string;
  section: string;
  title: string;
  obfuscate: boolean;
  id: string;
  href: string;
  haystack: string;
}

function settingsIndex(): SettingsEntry[] {
  return entries.map(
    ([page, section, title, id, keywords, obfuscate = false]) => {
      const entry = {
        page: t(`settings.tabs.${page}`),
        section: section ? t(section) : "Discord",
        title: t(title),
        obfuscate,
        id,
        href: `/settings/${page}#setting-${id}`,
      };
      return {
        ...entry,
        haystack:
          `${entry.title} ${entry.section} ${entry.page} ${page} ${keywords}`.toLowerCase(),
      };
    },
  );
}

export function searchSettings(query: string, limit = 3) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const title = (entry: SettingsEntry) => entry.title.toLowerCase();
  const mobileApp = isMobileApp();
  return settingsIndex()
    .filter((entry) => !mobileApp || entry.id !== "launch-mode")
    .filter((entry) => words.every((word) => entry.haystack.includes(word)))
    .map((entry) => ({
      entry,
      rank: title(entry).startsWith(words[0])
        ? 0
        : title(entry).includes(words[0])
          ? 1
          : 2,
    }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
