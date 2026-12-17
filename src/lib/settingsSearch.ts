const entries: [string, string, string, string, string, boolean?][] = [
  ["General", "Behavior", "Library Mode", "library-mode", "home page"],
  [
    "General",
    "Behavior",
    "Keep Screen Awake",
    "keep-screen-awake",
    "sleep dim lock wake",
  ],
  [
    "General",
    "Behavior",
    "Launch Mode",
    "launch-mode",
    "new tab current tab proxy",
  ],
  ["General", "Playing", "Aspect Ratio", "aspect-ratio", "size"],
  [
    "General",
    "Playing",
    "Game Controls",
    "game-controls",
    "toolbar compact overlay",
    true,
  ],
  [
    "General",
    "Playing",
    "Overlay Shortcut",
    "overlay-shortcut",
    "keybind hotkey shift tab",
  ],
  ["General", "Discord", "Discord Rich Presence", "discord", "status activity"],
  ["Storage", "Offline", "Offline Storage", "offline", "cache space usage"],
  ["Storage", "Downloads", "Downloads", "downloads", "offline remove"],
  ["Storage", "Backups", "Backups", "backups", "export import transfer"],
  ["Appearance", "Look", "Themes", "themes", "dark light color"],
  ["Appearance", "Look", "Rounding", "rounding", "corners radius"],
  ["Appearance", "Library", "Cards", "cards", "compact showcase"],
  ["Appearance", "Library", "Favorites on Top", "favorites-on-top", "pinned"],
  ["Appearance", "Advanced", "Custom CSS", "custom-css", "style"],
  ["Sidebar", "Layout", "Collapsed", "collapsed", "compact sidebar", true],
  ["Sidebar", "Layout", "Sort", "sidebar-sort", "order", true],
  ["Sidebar", "Toolbar", "Collapse Button", "sidebarCollapseButton", "", true],
  ["Sidebar", "Toolbar", "Search Button", "sidebarSearchButton", "", true],
  ["Sidebar", "Toolbar", "Random Button", "sidebarRandomButton", "dice", true],
  ["Cloaking", "Tab", "Tab Mask", "tab-mask", "title icon disguise", true],
  ["Cloaking", "Tab", "Custom Tab Mask", "custom-mask", "title icon", true],
  ["Cloaking", "Tab", "Auto Mask", "auto-mask", "", true],
  ["Cloaking", "Protection", "Panic Key", "panic-key", "redirect escape", true],
  ["Cloaking", "Protection", "Close Prevention", "close-prevention", "", true],
  [
    "Cloaking",
    "Protection",
    "about:blank Cloak",
    "about-blank-cloak",
    "",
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

export const settingsIndex: SettingsEntry[] = entries.map(
  ([page, section, title, id, keywords, obfuscate = false]) => ({
    page,
    section,
    title,
    obfuscate,
    id,
    href: `/settings/${page.toLowerCase()}#setting-${id}`,
    haystack: `${title} ${section} ${page} ${keywords}`.toLowerCase(),
  }),
);

export function searchSettings(query: string, limit = 3) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const title = (entry: SettingsEntry) => entry.title.toLowerCase();
  return settingsIndex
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
