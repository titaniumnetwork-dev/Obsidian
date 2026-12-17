import { compareAlphabetical as byTitle } from "#lib/search.ts";
import type { MessageKey } from "#lib/i18n.svelte.ts";
import type { CatalogItem, PlayTimeEntry } from "#lib/types.ts";

export type SortMode =
  "alphabetical" | "alphabetical_reverse" | "recent" | "most_played" | "newest";

export interface SortOption {
  value: SortMode;
  label: MessageKey;
}

type Comparator = (a: CatalogItem, b: CatalogItem) => number;

export const SORT_OPTIONS: SortOption[] = [
  { value: "alphabetical", label: "sort.name" },
  { value: "alphabetical_reverse", label: "sort.nameReverse" },
  { value: "recent", label: "sort.recent" },
  { value: "most_played", label: "sort.mostPlayed" },
];

export const STORE_SORT_OPTIONS: SortOption[] = [
  { value: "alphabetical", label: "sort.name" },
  { value: "alphabetical_reverse", label: "sort.nameReverse" },
  { value: "newest", label: "sort.newest" },
];

export function sortLabel(value: string, options = SORT_OPTIONS) {
  return options.find((option) => option.value === value)?.label;
}

export function gameComparator(
  mode: string,
  playTime: Record<string, Partial<PlayTimeEntry>> = {},
): Comparator {
  const stat = (item: CatalogItem, key: keyof PlayTimeEntry) =>
    Number(playTime[item.id]?.[key]) || 0;

  switch (mode) {
    case "alphabetical":
      return byTitle;
    case "alphabetical_reverse":
      return (a, b) => byTitle(b, a);
    case "recent":
      return (a, b) =>
        stat(b, "lastPlayed") - stat(a, "lastPlayed") || byTitle(a, b);
    case "most_played":
      return (a, b) =>
        stat(b, "playTime") - stat(a, "playTime") || byTitle(a, b);
    case "newest":
      return (a, b) => (b.dateAdded || 0) - (a.dateAdded || 0) || byTitle(a, b);
    default:
      return () => 0;
  }
}
