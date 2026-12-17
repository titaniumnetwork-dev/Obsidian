import {
  HardDrive,
  Palette,
  PanelLeft,
  Shield,
  SlidersHorizontal,
  type Icon,
} from "#lib/components/icons/index.ts";
import type { MessageKey } from "#lib/i18n.svelte.ts";

export const settingsTabs: {
  name: MessageKey;
  href: string;
  icon: Icon;
}[] = [
  {
    name: "settings.tabs.general",
    href: "/settings/general",
    icon: SlidersHorizontal,
  },
  { name: "settings.tabs.storage", href: "/settings/storage", icon: HardDrive },
  {
    name: "settings.tabs.appearance",
    href: "/settings/appearance",
    icon: Palette,
  },
  { name: "settings.tabs.sidebar", href: "/settings/sidebar", icon: PanelLeft },
  { name: "settings.tabs.cloaking", href: "/settings/cloaking", icon: Shield },
];
