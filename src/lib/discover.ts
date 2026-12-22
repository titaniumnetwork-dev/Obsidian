import type {
  CatalogItem,
  Collections,
  PlayTimeEntry,
  ResolvedCollection,
} from "#lib/types.ts";

function dayNumber(date = new Date()) {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  );
}

function seeded(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hashId(id: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193);
  }
  return hash;
}

export function dailyPick(
  catalog: CatalogItem[],
  date = new Date(),
): CatalogItem | null {
  const dayStart = new Date(date).setHours(0, 0, 0, 0);
  const day = dayNumber(date);
  let best: CatalogItem | null = null;
  let bestScore = -1;
  for (const item of catalog) {
    if ((item.dateAdded || 0) >= dayStart) continue;
    const score = seeded(hashId(item.id) ^ day);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return best;
}

export function lastPlayedItem(
  catalog: CatalogItem[],
  installed: string[],
  playTime: Record<string, Partial<PlayTimeEntry>>,
): CatalogItem | null {
  let best: CatalogItem | null = null;
  let bestTime = 0;
  for (const item of catalog) {
    const time = Number(playTime[item.id]?.lastPlayed) || 0;
    if (time > bestTime && installed.includes(item.id)) {
      best = item;
      bestTime = time;
    }
  }
  return best;
}

export function similarTo(
  source: CatalogItem | null | undefined,
  catalog: CatalogItem[],
  installed: string[],
  limit = 16,
): CatalogItem[] {
  if (!source) return [];
  const tags = new Set(source.tags);
  return catalog
    .filter((item) => item.id !== source.id && !installed.includes(item.id))
    .map((item) => ({
      item,
      score: item.tags.filter((tag) => tags.has(tag)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.item.dateAdded - a.item.dateAdded)
    .slice(0, limit)
    .map(({ item }) => item);
}

export function popularIn(
  tag: string,
  catalog: CatalogItem[],
  popular: string[],
  featured: string[],
  limit = 16,
): CatalogItem[] {
  const rank = (id: string, list: string[]) => {
    const index = list.indexOf(id);
    return index < 0 ? Infinity : index;
  };
  return catalog
    .filter((item) => item.tags.includes(tag))
    .sort(
      (a, b) =>
        rank(a.id, popular) - rank(b.id, popular) ||
        rank(a.id, featured) - rank(b.id, featured) ||
        b.dateAdded - a.dateAdded,
    )
    .slice(0, limit);
}

export function resolveCollections(
  collections: Collections,
  catalogById: Map<string, CatalogItem>,
): ResolvedCollection[] {
  return Object.entries(collections).map(([id, collection]) => ({
    id,
    title: collection.title,
    items: (collection.items ?? [])
      .map((itemId) => catalogById.get(itemId))
      .filter((item): item is CatalogItem => Boolean(item)),
  }));
}

export function storeCollections(
  all: ResolvedCollection[],
  limit = 8,
): ResolvedCollection[] {
  return all
    .filter((collection) => collection.items.length >= 3)
    .slice(0, limit);
}
