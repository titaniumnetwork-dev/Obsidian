import {
  HardDrive,
  Palette,
  PanelLeft,
  Shield,
  SlidersHorizontal,
} from "#lib/components/icons/index.ts";

export const settingsTabs = [
  { name: "General", href: "/settings/general", icon: SlidersHorizontal },
  { name: "Storage", href: "/settings/storage", icon: HardDrive },
  { name: "Appearance", href: "/settings/appearance", icon: Palette },
  { name: "Sidebar", href: "/settings/sidebar", icon: PanelLeft },
  { name: "Cloaking", href: "/settings/cloaking", icon: Shield },
];
