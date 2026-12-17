export interface Shortcut {
  code: string;
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
  meta: boolean;
}

export const DEFAULT_OVERLAY_SHORTCUT: Shortcut = {
  code: "Tab",
  shift: true,
  ctrl: false,
  alt: false,
  meta: false,
};

const MODIFIER_CODES = new Set([
  "ShiftLeft",
  "ShiftRight",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
  "MetaRight",
]);

export function shortcutFromEvent(e: KeyboardEvent): Shortcut | null {
  if (MODIFIER_CODES.has(e.code)) return null;
  return {
    code: e.code,
    shift: e.shiftKey,
    ctrl: e.ctrlKey,
    alt: e.altKey,
    meta: e.metaKey,
  };
}

export function matchesShortcut(
  e: KeyboardEvent,
  shortcut: Shortcut | null | undefined,
) {
  return Boolean(
    shortcut &&
    e.code === shortcut.code &&
    e.shiftKey === shortcut.shift &&
    e.ctrlKey === shortcut.ctrl &&
    e.altKey === shortcut.alt &&
    e.metaKey === shortcut.meta,
  );
}

export function shortcutKeys(shortcut: Shortcut | null | undefined): string[] {
  if (!shortcut) return [];
  return [
    shortcut.ctrl && "ControlLeft",
    shortcut.alt && "AltLeft",
    shortcut.shift && "ShiftLeft",
    shortcut.meta && "MetaLeft",
    shortcut.code,
  ].filter((key): key is string => Boolean(key));
}
