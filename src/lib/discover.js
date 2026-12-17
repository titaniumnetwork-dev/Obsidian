function dayNumber(date = new Date()) {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  );
}

function seeded(seed) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function dailyPick(catalog, date = new Date()) {
  if (catalog.length === 0) return null;
  const ordered = catalog.toSorted((a, b) => (a.id < b.id ? -1 : 1));
  return ordered[Math.floor(seeded(dayNumber(date)) * ordered.length)];
}

export function lastPlayedItem(catalog, installed, playTime) {
  let best = null;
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

export function similarTo(source, catalog, installed, limit = 16) {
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

export function popularIn(tag, catalog, popular, featured, limit = 16) {
  const rank = (id, list) => {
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

export function resolveCollections(collections, catalogById) {
  return Object.entries(collections).map(([id, collection]) => ({
    id,
    title: collection.title,
    items: (collection.items ?? [])
      .map((itemId) => catalogById.get(itemId))
      .filter(Boolean),
  }));
}

export function storeCollections(all, pinned, installed, limit = 8) {
  const pinRank = (id) => {
    const index = pinned.indexOf(id);
    return index < 0 ? Infinity : index;
  };
  const owned = (collection) =>
    collection.items.some((item) => installed.includes(item.id)) ? 0 : 1;
  return all
    .filter((collection) => collection.items.length >= 3)
    .sort(
      (a, b) =>
        pinRank(a.id) - pinRank(b.id) ||
        owned(a) - owned(b) ||
        b.items.length - a.items.length,
    )
    .slice(0, limit);
}
