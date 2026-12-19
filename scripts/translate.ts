import { readFile, writeFile } from "node:fs/promises";

type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
type Tree = { [key: string]: string | Plural | Tree };

const DIR = new URL("../src/lib/i18n/", import.meta.url);
const LOCALES: Record<string, string> = {
  es: "es",
  fr: "fr",
  de: "de",
  it: "it",
  "pt-BR": "pt",
  nl: "nl",
  pl: "pl",
  tr: "tr",
  ru: "ru",
  uk: "uk",
  id: "id",
  vi: "vi",
  fil: "tl",
  hi: "hi",
  ja: "ja",
  ko: "ko",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
};
const KEEP = [
  "Obsidian",
  "Discord",
  "DMCA",
  "Cloudflare",
  "EmulatorJS",
  "Ruffle",
  "Flash",
  "CSS",
  "URL",
  "about:blank",
  "Esc",
];
const BATCH = 40;
const HINTS: Record<string, string> = {
  "common.play": "video game button",
  "common.resume": "continue playing",
  "common.store": "shop",
  "nav.store": "shop",
  "home.store": "shop",
  "settings.appearance.look": "appearance settings section",
  "settings.appearance.sharp": "corner style",
  "settings.appearance.soft": "corner style",
  "settings.appearance.flavor": "color theme variant",
  "settings.appearance.cards": "display style",
  "settings.appearance.showcase": "display style",
  "settings.cloaking.tab": "browser tab",
  "launch.controller": "gamepad",
  "launch.shaderSmooth": "video filter",
  "launch.shaderNone": "video filter",
  "card.hold": "press and hold",
  "game.porter": "person who ported the game",
};
const SOURCES: Record<string, string> = {
  "settings.appearance.look": "Style",
};
const OVERRIDES: Record<string, Record<string, string>> = {
  de: { "nav.store": "Shop", "common.store": "Shop" },
  ja: {
    "common.resume": "再開",
    "nav.store": "ストア",
    "common.store": "ストア",
  },
  ko: {
    "common.resume": "계속하기",
    "nav.store": "스토어",
    "common.store": "스토어",
  },
  ru: { "nav.home": "Главная" },
  uk: { "nav.home": "Головна" },
};
const GENRE_HINT = "video game genre";

function hintFor(key: string, text: string) {
  if (HINTS[key]) return HINTS[key];
  if (key.startsWith("genres.")) return GENRE_HINT;
  if (key.startsWith("legal.")) return null;
  if (text.includes("(") || text.split(/\s+/).length > 3) return null;
  return "button";
}

const args = process.argv.slice(2);
const retranslate = args.filter((arg) => !arg.startsWith("-"));
const only = args.find((arg) => arg.startsWith("--locale="))?.slice(9);

const isPlural = (value: unknown): value is Plural =>
  typeof value === "object" && value !== null && "other" in value;

function flatten(
  tree: Tree,
  prefix = "",
  out = new Map<string, string | Plural>(),
) {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string" || isPlural(value)) out.set(path, value);
    else flatten(value, path, out);
  }
  return out;
}

function unflatten(map: Map<string, string | Plural>) {
  const tree: Tree = {};
  for (const [path, value] of map) {
    const parts = path.split(".");
    let node = tree;
    for (const part of parts.slice(0, -1)) node = (node[part] ??= {}) as Tree;
    node[parts.at(-1)!] = value;
  }
  return tree;
}

function protect(text: string) {
  const tokens: string[] = [];
  const pattern = new RegExp(
    `\\{\\w+\\}|${KEEP.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}`,
    "g",
  );
  const masked = text.replace(pattern, (match) => {
    tokens.push(match);
    return `[[${tokens.length - 1}]]`;
  });
  return { masked, tokens };
}

function restore(text: string, tokens: string[]) {
  let result = text.replace(
    /\[\[\s*(\d+)\s*\]\]/g,
    (match, index: string) => tokens[Number(index)] ?? match,
  );
  if (tokens.some((token) => !result.includes(token))) return null;
  result = result.replace(/\s+([!?:;])/g, (match, mark: string) =>
    /[!?:;]/.test(mark) ? match : mark,
  );
  return result;
}

async function request(texts: string[], target: string): Promise<string[]> {
  const body = new URLSearchParams();
  for (const text of texts) body.append("q", text);
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=${target}&dt=t`,
      { method: "POST", body },
    );
    if (res.ok) {
      const data = (await res.json()) as string | string[] | [string, string][];
      const list = Array.isArray(data) ? data : [data];
      return list.map((item) => (Array.isArray(item) ? item[0] : item));
    }
    if (attempt >= 4) throw new Error(`Translate failed (${res.status})`);
    await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)));
  }
}

async function translateAll(
  texts: string[],
  hints: (string | null)[],
  target: string,
) {
  const prepared = texts.map((text, index) => {
    const item = protect(text);
    return hints[index]
      ? { ...item, masked: `${item.masked} (${hints[index]})` }
      : item;
  });
  const out: string[] = [];
  for (let i = 0; i < prepared.length; i += BATCH) {
    const chunk = prepared.slice(i, i + BATCH);
    const results = await request(
      chunk.map((item) => item.masked),
      target,
    );
    chunk.forEach((item, index) => {
      let raw = results[index] ?? "";
      if (hints[i + index]) {
        raw = raw.replace(/\s*[(（][^()（）]*[)）]\s*$/, "");
        if (!texts[i + index].includes(")"))
          raw = raw.replace(/\s*[^\s()（）]*[)）]$/, "");
      }
      const restored = restore(raw, item.tokens);
      const source = texts[i + index];
      let text = restored ?? source;
      if (/[.。]$/.test(text) && !/[.!?]$/.test(source))
        text = text.slice(0, -1);
      if (/^[A-Z]/.test(source))
        text = text.charAt(0).toLocaleUpperCase(target) + text.slice(1);
      out.push(text);
      if (restored === null) console.warn(`  kept English for "${source}"`);
    });
  }
  return out;
}

function sampleFor(locale: string, category: Intl.LDMLPluralRule) {
  const rules = new Intl.PluralRules(locale);
  for (const n of [1, ...Array.from({ length: 998 }, (_, i) => i + 2)]) {
    if (rules.select(n) === category) return n;
  }
  return null;
}

const english = flatten(
  JSON.parse(await readFile(new URL("en.json", DIR), "utf8")),
);

for (const [locale, target] of Object.entries(LOCALES)) {
  if (only && only !== locale) continue;
  const file = new URL(`${locale}.json`, DIR);
  let existing = new Map<string, string | Plural>();
  try {
    existing = flatten(JSON.parse(await readFile(file, "utf8")));
  } catch {}

  const stale = (key: string) =>
    !existing.has(key) ||
    retranslate.some(
      (prefix) => key === prefix || key.startsWith(`${prefix}.`),
    );

  const jobs: {
    key: string;
    category?: Intl.LDMLPluralRule;
    sample?: number;
    text: string;
  }[] = [];
  for (const [key, value] of english) {
    if (!stale(key)) continue;
    if (typeof value === "string") {
      jobs.push({ key, text: SOURCES[key] ?? value });
      continue;
    }
    const categories = new Intl.PluralRules(locale).resolvedOptions()
      .pluralCategories;
    for (const category of categories) {
      const sample = sampleFor(locale, category);
      if (sample === null) continue;
      const source = category === "one" && value.one ? value.one : value.other;
      jobs.push({
        key,
        category,
        sample,
        text: source.replaceAll("{count}", String(sample)),
      });
    }
  }

  if (!jobs.length) {
    console.log(`${locale}: up to date`);
  } else {
    console.log(`${locale}: translating ${jobs.length} strings`);
    const results = await translateAll(
      jobs.map((job) => job.text),
      jobs.map((job) => (job.category ? null : hintFor(job.key, job.text))),
      target,
    );
    const plurals = new Map<string, Plural>();
    jobs.forEach((job, index) => {
      let text = results[index];
      if (job.sample !== undefined) {
        const digits = String(job.sample);
        text = text.includes(digits)
          ? text.replace(digits, "{count}")
          : (english.get(job.key) as Plural).other;
      }
      if (!job.category) {
        existing.set(job.key, text);
        return;
      }
      const plural = plurals.get(job.key) ?? ({} as Plural);
      plural[job.category] = text;
      plurals.set(job.key, plural);
    });
    for (const [key, plural] of plurals) {
      plural.other ??=
        plural.many ??
        plural.few ??
        plural.one ??
        (english.get(key) as Plural).other;
      existing.set(key, plural);
    }
  }

  for (const [key, value] of Object.entries(OVERRIDES[locale] ?? {})) {
    if (english.has(key)) existing.set(key, value);
  }

  const ordered = new Map<string, string | Plural>();
  for (const key of english.keys()) {
    const value = existing.get(key);
    if (value !== undefined) ordered.set(key, value);
  }
  await writeFile(file, `${JSON.stringify(unflatten(ordered), null, 2)}\n`);
}
