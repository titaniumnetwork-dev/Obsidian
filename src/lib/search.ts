import { emulators, type Emulator } from "#lib/emulators.ts";

interface Weights {
  exact: number;
  prefix: number;
  wordPrefix: number;
  acronym: number;
  substring: number;
  fuzzy: number;
}

interface Field {
  text: string;
  words: string[];
  compact: string;
  acronym: string;
  stems: string[];
  stemText: string;
}

export interface ParsedQuery {
  text: string;
  compact: string;
  tokens: string[];
}

interface GameIndex {
  title: Field;
  developer: Field;
  tags: Field[];
  meta: Field[];
}

interface EmulatorIndex {
  title: Field;
  shortTitle: Field;
  company: Field;
  meta: Field[];
}

type Titled = { title?: string };

export interface Searchable {
  id: string;
  title: string;
  tags?: string[];
  developer?: string;
  type?: string;
  emulator?: string;
}

const EMULATOR_MAP = new Map(emulators.map((emu) => [emu.id, emu]));
const COLLATOR = new Intl.Collator("en", {
  sensitivity: "base",
  numeric: true,
});
const gameIndexCache = new WeakMap<Searchable, GameIndex>();
const emulatorIndexCache = new WeakMap<Emulator, EmulatorIndex>();

const TITLE_WEIGHTS: Weights = {
  exact: 120,
  prefix: 100,
  wordPrefix: 80,
  acronym: 70,
  substring: 60,
  fuzzy: 30,
};

const TAG_WEIGHTS: Weights = {
  exact: 48,
  prefix: 40,
  wordPrefix: 34,
  acronym: 30,
  substring: 22,
  fuzzy: 12,
};

const DEV_WEIGHTS: Weights = {
  exact: 44,
  prefix: 36,
  wordPrefix: 30,
  acronym: 0,
  substring: 20,
  fuzzy: 10,
};

const META_WEIGHTS: Weights = {
  exact: 32,
  prefix: 26,
  wordPrefix: 22,
  acronym: 18,
  substring: 14,
  fuzzy: 0,
};

const ROMAN_NUMERALS = new Map([
  ["ii", "2"],
  ["iii", "3"],
  ["iv", "4"],
  ["vi", "6"],
  ["vii", "7"],
  ["viii", "8"],
  ["ix", "9"],
  ["xi", "11"],
  ["xii", "12"],
  ["xiii", "13"],
]);

const FILLER_WORDS = new Set([
  "a",
  "an",
  "and",
  "the",
  "of",
  "game",
  "games",
  "play",
  "online",
  "free",
]);

const MISS_PENALTY = 40;

let dpPrev2 = new Uint16Array(64);
let dpPrev = new Uint16Array(64);
let dpCurr = new Uint16Array(64);

function ensureDpSize(size: number) {
  if (dpPrev.length < size) {
    dpPrev2 = new Uint16Array(size);
    dpPrev = new Uint16Array(size);
    dpCurr = new Uint16Array(size);
  }
}

export function compareAlphabetical(a: Titled, b: Titled) {
  return COLLATOR.compare(a.title || "", b.title || "");
}

function cleanPreservingCase(value: unknown) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘]/g, "")
    .replace(/\s+&\s+/g, " and ");
}

function normalizeText(value: unknown) {
  const text = cleanPreservingCase(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!text) return text;
  return text
    .split(" ")
    .map((word) => ROMAN_NUMERALS.get(word) ?? word)
    .join(" ");
}

function stem(word: string) {
  if (word.length < 4 || !word.endsWith("s") || word.endsWith("ss")) {
    return word;
  }
  if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
  if (/(ch|sh|x|z)es$/.test(word)) return word.slice(0, -2);
  return word.slice(0, -1);
}

function makeAcronym(raw: unknown, words: string[]) {
  if (words.length < 2) return "";
  const rawStr = String(raw ?? "");
  const isAllCaps =
    rawStr === rawStr.toUpperCase() && rawStr !== rawStr.toLowerCase();
  const rawWords = cleanPreservingCase(rawStr)
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);

  return words
    .map((word, i) => {
      if (/^\d+[a-z]?$/.test(word)) return word;
      const orig = rawWords[i];
      if (
        !isAllCaps &&
        orig &&
        orig.length >= 2 &&
        orig.length <= 3 &&
        /^[A-Z]+$/.test(orig)
      ) {
        return word;
      }
      return word[0];
    })
    .join("");
}

function makeField(raw: unknown): Field {
  const text = normalizeText(raw);
  const words = text ? text.split(" ") : [];
  const compact = words.join("");
  const acronym = makeAcronym(raw, words);
  const stems = words.map(stem);
  return { text, words, compact, acronym, stems, stemText: stems.join(" ") };
}

export function parseSearchQuery(rawQuery: string): ParsedQuery {
  const text = normalizeText(rawQuery);
  const rawTokens = text ? text.split(" ") : [];
  const unique = rawTokens.length > 1 ? [...new Set(rawTokens)] : rawTokens;
  const meaningful = unique.filter((token) => !FILLER_WORDS.has(token));
  const tokens = meaningful.length > 0 ? meaningful : unique;
  return {
    text,
    compact: rawTokens.join(""),
    tokens,
  };
}

function isTransposition(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      if (diff === -1) {
        diff = i;
      } else {
        return (
          i === diff + 1 &&
          a[diff] === b[i] &&
          a[i] === b[diff] &&
          a.slice(i + 1) === b.slice(i + 1)
        );
      }
    }
  }
  return false;
}

function editDistance(a: string, b: string, maxDist: number) {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return Infinity;

  ensureDpSize(lenB + 1);
  let prev2 = dpPrev2;
  let prev = dpPrev;
  let curr = dpCurr;

  for (let j = 0; j <= lenB; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= lenA; i++) {
    curr[0] = i;
    let rowMin = i;

    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, prev2[j - 2] + 1);
      }

      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDist) return Infinity;

    const tmp = prev2;
    prev2 = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lenB];
}

function scoreField(field: Field, token: string, weights: Weights) {
  if (!field.text || !token) return 0;
  if (field.text === token || field.compact === token) return weights.exact;
  if (
    field.text.startsWith(token) ||
    (token.length >= 3 && field.compact.startsWith(token))
  ) {
    return weights.prefix;
  }
  if (field.words.some((word) => word.startsWith(token))) {
    return weights.wordPrefix;
  }
  const tokenStem = stem(token);
  if (field.stemText === tokenStem) return weights.exact - 4;
  if (
    tokenStem.length >= 3 &&
    field.stems.some((word) => word.startsWith(tokenStem))
  ) {
    return weights.wordPrefix - 2;
  }
  if (
    weights.acronym > 0 &&
    token.length >= 2 &&
    field.acronym &&
    field.acronym.startsWith(token)
  ) {
    return field.acronym === token ? weights.acronym : weights.acronym - 10;
  }
  if (
    token.length >= 3 &&
    (field.text.includes(token) || field.compact.includes(token))
  ) {
    return weights.substring;
  }

  if (weights.fuzzy > 0 && token.length >= 4) {
    if (token.length === 4) {
      return field.words.some((word) => isTransposition(token, word))
        ? weights.fuzzy
        : 0;
    }

    const maxDist = token.length >= 8 ? 2 : 1;
    let bestDist = Infinity;

    for (const word of field.words) {
      if (word.length < 4) continue;
      const dist = editDistance(token, word, maxDist);
      if (dist < bestDist) bestDist = dist;
      if (bestDist === 1) break;
    }

    if (bestDist > 1 && field.words.length > 1) {
      const compactDist = editDistance(token, field.compact, maxDist);
      if (compactDist < bestDist) bestDist = compactDist;
    }

    if (bestDist <= maxDist) {
      return weights.fuzzy - (bestDist - 1) * 8;
    }
  }

  return 0;
}

function scoreFieldList(fields: Field[], token: string, weights: Weights) {
  let best = 0;
  for (const field of fields) {
    const score = scoreField(field, token, weights);
    if (score > best) best = score;
  }
  return best;
}

function hasOrderedWords(fieldWords: string[], tokens: string[]) {
  let idx = 0;
  for (const token of tokens) {
    let found = false;
    while (idx < fieldWords.length) {
      if (fieldWords[idx++].startsWith(token)) {
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

function scoreTitlePhrase(titleField: Field, parsed: ParsedQuery) {
  if (
    titleField.text === parsed.text ||
    titleField.compact === parsed.compact
  ) {
    return 160;
  }
  if (
    titleField.text.startsWith(parsed.text) ||
    (parsed.compact.length >= 3 &&
      titleField.compact.startsWith(parsed.compact))
  ) {
    return 110;
  }
  if (
    parsed.text.length >= 2 &&
    (titleField.text.includes(parsed.text) ||
      (parsed.compact.length >= 3 &&
        titleField.compact.includes(parsed.compact)))
  ) {
    return 70;
  }
  if (
    parsed.compact.length >= 2 &&
    titleField.acronym &&
    titleField.acronym === parsed.compact
  ) {
    return 55;
  }
  return 0;
}

function getGameIndex(item: Searchable): GameIndex {
  const existing = gameIndexCache.get(item);
  if (existing) return existing;

  const emu = item.emulator ? EMULATOR_MAP.get(item.emulator) : null;
  const metaSources = [
    item.id,
    item.type,
    emu?.title,
    emu?.shortTitle,
    emu?.company,
    emu?.id,
  ].filter(Boolean);

  const cached: GameIndex = {
    title: makeField(item.title),
    developer: makeField(item.developer),
    tags: Array.isArray(item.tags)
      ? item.tags.map((tag) => makeField(tag))
      : [],
    meta: metaSources.map((entry) => makeField(entry)),
  };

  gameIndexCache.set(item, cached);
  return cached;
}

export function scoreGame(
  item: Searchable,
  queryOrParsed: string | ParsedQuery,
) {
  const parsed =
    typeof queryOrParsed === "string"
      ? parseSearchQuery(queryOrParsed)
      : queryOrParsed;
  if (!parsed || parsed.tokens.length === 0) return 1;

  const index = getGameIndex(item);
  const allowedMisses = parsed.tokens.length >= 3 ? 1 : 0;
  let total = 0;
  let misses = 0;
  let allInTitle = true;

  for (const token of parsed.tokens) {
    const titleScore = scoreField(index.title, token, TITLE_WEIGHTS);
    const tagScore = scoreFieldList(index.tags, token, TAG_WEIGHTS);
    const devScore = scoreField(index.developer, token, DEV_WEIGHTS);
    const metaScore = scoreFieldList(index.meta, token, META_WEIGHTS);

    const best = Math.max(titleScore, tagScore, devScore, metaScore);
    if (best === 0) {
      if (++misses > allowedMisses) return 0;
      allInTitle = false;
      total -= MISS_PENALTY;
      continue;
    }

    if (titleScore === 0) allInTitle = false;
    total += best;
    if (titleScore > 0 && (tagScore > 0 || devScore > 0)) {
      total += 6;
    }
  }

  total += scoreTitlePhrase(index.title, parsed);

  if (allInTitle) {
    if (parsed.tokens.length > 1) {
      total += 35;
      if (hasOrderedWords(index.title.words, parsed.tokens)) {
        total += 15;
      }
    }
    if (index.title.words.length > 0) {
      total += Math.round(
        (Math.min(parsed.tokens.length, index.title.words.length) /
          index.title.words.length) *
          12,
      );
    }
  }

  if (index.tags.some((tag) => tag.text === parsed.text)) {
    total += 50;
  }

  if (index.developer.text === parsed.text) {
    total += 45;
  }

  return Math.max(total, misses > 0 ? 1 : 0);
}

export function filterAndRankGames<T extends Searchable>(
  items: T[],
  rawQuery: string,
  tieBreaker: (a: T, b: T) => number = compareAlphabetical,
): T[] {
  const parsed = parseSearchQuery(rawQuery);
  if (parsed.tokens.length === 0) {
    return [...items].sort(tieBreaker);
  }

  return items
    .map((item) => ({ item, score: scoreGame(item, parsed) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || tieBreaker(a.item, b.item))
    .map((entry) => entry.item);
}

function getEmulatorIndex(emu: Emulator): EmulatorIndex {
  const existing = emulatorIndexCache.get(emu);
  if (existing) return existing;

  const cached: EmulatorIndex = {
    title: makeField(emu.title),
    shortTitle: makeField(emu.shortTitle),
    company: makeField(emu.company),
    meta: [
      makeField(emu.id),
      makeField((emu.accept || "").replaceAll(".", " ")),
    ],
  };

  emulatorIndexCache.set(emu, cached);
  return cached;
}

function scoreEmulator(emu: Emulator, parsed: ParsedQuery) {
  const index = getEmulatorIndex(emu);
  let total = 0;

  for (const token of parsed.tokens) {
    const titleScore = Math.max(
      scoreField(index.title, token, TITLE_WEIGHTS),
      scoreField(index.shortTitle, token, TITLE_WEIGHTS),
    );
    const companyScore = scoreField(index.company, token, DEV_WEIGHTS);
    const metaScore = scoreFieldList(index.meta, token, META_WEIGHTS);

    const best = Math.max(titleScore, companyScore, metaScore);
    if (best === 0) return 0;
    total += best;
  }

  total += Math.max(
    scoreTitlePhrase(index.title, parsed),
    scoreTitlePhrase(index.shortTitle, parsed),
  );

  if (index.company.text === parsed.text) {
    total += 45;
  }

  return total;
}

export function filterAndRankEmulators(
  items: Emulator[],
  rawQuery: string,
  tieBreaker: (a: Emulator, b: Emulator) => number = compareAlphabetical,
): Emulator[] {
  const parsed = parseSearchQuery(rawQuery);
  if (parsed.tokens.length === 0) {
    return [...items].sort(tieBreaker);
  }

  return items
    .map((item) => ({ item, score: scoreEmulator(item, parsed) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || tieBreaker(a.item, b.item))
    .map((entry) => entry.item);
}
