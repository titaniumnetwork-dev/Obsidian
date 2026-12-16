import { compareAlphabetical as byTitle } from "#lib/search.js";

export const SORT_OPTIONS = [
  { value: "alphabetical", label: "Name" },
  { value: "alphabetical_reverse", label: "Name (Z-A)" },
  { value: "recent", label: "Recently Played" },
  { value: "most_played", label: "Most Played" },
];

export function sortLabel(value) {
  return SORT_OPTIONS.find((option) => option.value === value)?.label ?? "";
}

export function gameComparator(mode, playTime = {}) {
  const stat = (item, key) => Number(playTime[item.id]?.[key]) || 0;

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
    default:
      return () => 0;
  }
}
