const KEY = "obsidian:recent-emulators";
const LIMIT = 6;

export function readRecentEmulators(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function markEmulatorUsed(id: string) {
  try {
    const ids = [id, ...readRecentEmulators().filter((item) => item !== id)];
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, LIMIT)));
  } catch {}
}
