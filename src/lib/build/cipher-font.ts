import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import wawoff2 from "wawoff2";

const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

const DEFAULT_FONT_PATH = path.resolve(
  process.cwd(),
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
);

const VIRTUAL_MODULE_ID = "virtual:cipher-font";
const RESOLVED_VIRTUAL_MODULE_ID = "\0" + VIRTUAL_MODULE_ID;
const VIRTUAL_CSS_ID = "virtual:cipher-font.css";
const RESOLVED_VIRTUAL_CSS_ID = "\0" + VIRTUAL_CSS_ID;

function createCipher() {
  const chars = [...ALPHABET];
  const shuffled = [...chars];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const encodeMap: Record<string, string> = Object.create(null);
  for (let i = 0; i < chars.length; i++) {
    encodeMap[chars[i]] = shuffled[i];
  }
  return encodeMap;
}

function sumUint32(buffer: Uint8Array) {
  let sum = 0;
  for (let i = 0; i < buffer.length; i += 4) {
    const b0 = buffer[i];
    const b1 = buffer[i + 1] ?? 0;
    const b2 = buffer[i + 2] ?? 0;
    const b3 = buffer[i + 3] ?? 0;
    const word = ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
    sum = (sum + word) >>> 0;
  }
  return sum;
}

function parseSfntTables(sfnt: Buffer) {
  const sfntVersion = sfnt.readUInt32BE(0);
  const numTables = sfnt.readUInt16BE(4);
  const tables = new Map<string, Buffer>();

  for (let i = 0; i < numTables; i++) {
    const recordOffset = 12 + i * 16;
    const tag = sfnt.subarray(recordOffset, recordOffset + 4).toString("ascii");
    const offset = sfnt.readUInt32BE(recordOffset + 8);
    const length = sfnt.readUInt32BE(recordOffset + 12);
    tables.set(tag, Buffer.from(sfnt.subarray(offset, offset + length)));
  }

  return { sfntVersion, tables };
}

function parseCmapTable(cmapBuf: Buffer) {
  const numSubtables = cmapBuf.readUInt16BE(2);
  let format12Offset: number | null = null;
  let format4Offset: number | null = null;

  for (let i = 0; i < numSubtables; i++) {
    const recordOffset = 4 + i * 8;
    const platformId = cmapBuf.readUInt16BE(recordOffset);
    const encodingId = cmapBuf.readUInt16BE(recordOffset + 2);
    const subtableOffset = cmapBuf.readUInt32BE(recordOffset + 4);
    const format = cmapBuf.readUInt16BE(subtableOffset);

    if (
      format === 12 &&
      ((platformId === 3 && encodingId === 10) || platformId === 0)
    ) {
      format12Offset = subtableOffset;
    } else if (
      format === 4 &&
      ((platformId === 3 && encodingId === 1) ||
        (platformId === 0 && encodingId === 3))
    ) {
      format4Offset = subtableOffset;
    }
  }

  const mapping = new Map<number, number>();

  if (format12Offset !== null) {
    const numGroups = cmapBuf.readUInt32BE(format12Offset + 12);
    for (let i = 0; i < numGroups; i++) {
      const groupOffset = format12Offset + 16 + i * 12;
      const startChar = cmapBuf.readUInt32BE(groupOffset);
      const endChar = cmapBuf.readUInt32BE(groupOffset + 4);
      const startGid = cmapBuf.readUInt32BE(groupOffset + 8);
      for (let cp = startChar; cp <= endChar; cp++) {
        const gid = startGid + (cp - startChar);
        if (gid !== 0) mapping.set(cp, gid);
      }
    }
    return mapping;
  }

  if (format4Offset !== null) {
    const segCountX2 = cmapBuf.readUInt16BE(format4Offset + 6);
    const segCount = segCountX2 / 2;
    const endBase = format4Offset + 14;
    const startBase = endBase + segCountX2 + 2;
    const deltaBase = startBase + segCountX2;
    const rangeBase = deltaBase + segCountX2;

    for (let i = 0; i < segCount; i++) {
      const endCode = cmapBuf.readUInt16BE(endBase + i * 2);
      const startCode = cmapBuf.readUInt16BE(startBase + i * 2);
      const idDelta = cmapBuf.readInt16BE(deltaBase + i * 2);
      const idRangeOffset = cmapBuf.readUInt16BE(rangeBase + i * 2);
      if (startCode === 0xffff && endCode === 0xffff) break;

      for (let cp = startCode; cp <= endCode; cp++) {
        let gid: number;
        if (idRangeOffset === 0) {
          gid = (cp + idDelta) & 0xffff;
        } else {
          const glyphOffset =
            rangeBase + i * 2 + idRangeOffset + (cp - startCode) * 2;
          gid = cmapBuf.readUInt16BE(glyphOffset);
          if (gid !== 0) {
            gid = (gid + idDelta) & 0xffff;
          }
        }
        if (gid !== 0) mapping.set(cp, gid);
      }
    }
    return mapping;
  }

  throw new Error("Unsupported cmap format");
}

function buildCmapFormat4(mapping: Map<number, number>) {
  const entries = [...mapping.entries()]
    .filter(([cp, gid]) => cp >= 0 && cp < 0xffff && gid > 0)
    .sort((a, b) => a[0] - b[0]);

  const segments: { start: number; end: number; delta: number }[] = [];
  for (const [cp, gid] of entries) {
    const delta = (gid - cp) & 0xffff;
    const prev = segments.at(-1);
    if (prev && cp === prev.end + 1 && delta === prev.delta) {
      prev.end = cp;
    } else {
      segments.push({ start: cp, end: cp, delta });
    }
  }
  segments.push({ start: 0xffff, end: 0xffff, delta: 1 });

  const segCount = segments.length;
  const segCountX2 = segCount * 2;
  const entrySelector = Math.floor(Math.log2(segCount));
  const searchRange = 2 * (1 << entrySelector);
  const subtableLength = 16 + segCount * 8;
  const subOffset = 20;
  const buf = Buffer.alloc(subOffset + subtableLength);

  buf.writeUInt16BE(2, 2);
  buf.writeUInt16BE(0, 4);
  buf.writeUInt16BE(3, 6);
  buf.writeUInt32BE(subOffset, 8);
  buf.writeUInt16BE(3, 12);
  buf.writeUInt16BE(1, 14);
  buf.writeUInt32BE(subOffset, 16);

  buf.writeUInt16BE(4, subOffset);
  buf.writeUInt16BE(subtableLength, subOffset + 2);
  buf.writeUInt16BE(segCountX2, subOffset + 6);
  buf.writeUInt16BE(searchRange, subOffset + 8);
  buf.writeUInt16BE(entrySelector, subOffset + 10);
  buf.writeUInt16BE(segCountX2 - searchRange, subOffset + 12);

  const endBase = subOffset + 14;
  const startBase = endBase + segCountX2 + 2;
  const deltaBase = startBase + segCountX2;

  for (let i = 0; i < segCount; i++) {
    const segment = segments[i];
    const signedDelta =
      segment.delta > 0x7fff ? segment.delta - 0x10000 : segment.delta;
    buf.writeUInt16BE(segment.end, endBase + i * 2);
    buf.writeUInt16BE(segment.start, startBase + i * 2);
    buf.writeInt16BE(signedDelta, deltaBase + i * 2);
  }

  return buf;
}

function buildSfnt(sfntVersion: number, tablesMap: Map<string, Buffer>) {
  const tags = [...tablesMap.keys()].sort();
  const numTables = tags.length;
  const entrySelector = Math.floor(Math.log2(numTables));
  const searchRange = (1 << entrySelector) * 16;

  let totalSize = 12 + numTables * 16;
  const entries = tags.map((tag) => {
    const raw = Buffer.from(tablesMap.get(tag)!);
    if (tag === "head") raw.writeUInt32BE(0, 8);
    const offset = totalSize;
    totalSize += Math.ceil(raw.length / 4) * 4;
    return { tag, raw, offset, checkSum: sumUint32(raw) };
  });

  const out = Buffer.alloc(totalSize);
  out.writeUInt32BE(sfntVersion, 0);
  out.writeUInt16BE(numTables, 4);
  out.writeUInt16BE(searchRange, 6);
  out.writeUInt16BE(entrySelector, 8);
  out.writeUInt16BE(numTables * 16 - searchRange, 10);

  let headOffset = -1;
  entries.forEach((entry, i) => {
    const recOff = 12 + i * 16;
    out.write(entry.tag, recOff, 4, "ascii");
    out.writeUInt32BE(entry.checkSum, recOff + 4);
    out.writeUInt32BE(entry.offset, recOff + 8);
    out.writeUInt32BE(entry.raw.length, recOff + 12);
    entry.raw.copy(out, entry.offset);
    if (entry.tag === "head") headOffset = entry.offset;
  });

  if (headOffset >= 0) {
    out.writeUInt32BE((0xb1b0afba - sumUint32(out)) >>> 0, headOffset + 8);
  }

  return out;
}

function assertValidRemap(
  rebuiltSfnt: Buffer,
  origCmap: Map<number, number>,
  encodeMap: Record<string, string>,
) {
  const tables = parseSfntTables(rebuiltSfnt).tables;
  for (const requiredTable of ["fvar", "gvar", "GPOS", "head", "cmap"]) {
    if (!tables.has(requiredTable)) {
      throw new Error(`Missing table ${requiredTable}`);
    }
  }

  const verifyCmap = parseCmapTable(tables.get("cmap")!);
  for (const ch of ALPHABET) {
    const encodedGid = verifyCmap.get(encodeMap[ch].codePointAt(0)!);
    const originalGid = origCmap.get(ch.codePointAt(0)!);
    if (encodedGid !== originalGid) {
      throw new Error(`Cipher glyph verification failed for '${ch}'`);
    }
  }

  if (verifyCmap.get(32) !== origCmap.get(32)) {
    throw new Error("Space glyph mismatch");
  }
}

async function remapFontWoff2(
  baseWoff2Buffer: Buffer,
  encodeMap: Record<string, string>,
) {
  const sfnt = Buffer.from(await wawoff2.decompress(baseWoff2Buffer));
  const { sfntVersion, tables } = parseSfntTables(sfnt);
  const origCmap = parseCmapTable(tables.get("cmap")!);
  const remappedCmap = new Map(origCmap);

  for (const plainChar of ALPHABET) {
    const origGid = origCmap.get(plainChar.codePointAt(0)!);
    if (!origGid) {
      throw new Error(`Missing glyph for '${plainChar}'`);
    }
    remappedCmap.set(encodeMap[plainChar].codePointAt(0)!, origGid);
  }

  tables.set("cmap", buildCmapFormat4(remappedCmap));
  const rebuilt = buildSfnt(sfntVersion, tables);
  assertValidRemap(rebuilt, origCmap, encodeMap);

  return Buffer.from(await wawoff2.compress(rebuilt));
}

async function createState(baseFontPath: string) {
  const encodeMap = createCipher();
  const fontFamily = `fn_${crypto.randomBytes(6).toString("hex")}`;
  const className = `c_${crypto.randomBytes(6).toString("hex")}`;
  const woff2Buffer = await remapFontWoff2(
    fs.readFileSync(baseFontPath),
    encodeMap,
  );
  const hash = crypto
    .createHash("sha256")
    .update(woff2Buffer)
    .digest("hex")
    .slice(0, 12);
  const assetFileName = `assets/f-${hash}.woff2`;

  const cssContent = `
@font-face {
  font-family: "${fontFamily}";
  src: url("/${assetFileName}") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: block;
}

.${className} {
  font-family: "${fontFamily}", "Inter Variable", ui-sans-serif, system-ui, sans-serif;
}
`.trim();

  return {
    encodeMap,
    fontFamily,
    className,
    assetFileName,
    woff2Buffer,
    cssContent,
  };
}

type CipherState = Awaited<ReturnType<typeof createState>>;

export function cipherFontPlugin(options: { fontPath?: string } = {}): Plugin {
  const baseFontPath = options.fontPath || DEFAULT_FONT_PATH;
  let statePromise: Promise<CipherState> | null = null;

  function ensureState() {
    if (!statePromise) {
      statePromise = createState(baseFontPath);
    }
    return statePromise;
  }

  return {
    name: "obsidian-cipher-font",
    enforce: "pre",

    async buildStart() {
      await ensureState();
    },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const state = await ensureState();
          if (req.url?.split("?")[0] === `/${state.assetFileName}`) {
            res.statusCode = 200;
            res.setHeader("Content-Type", "font/woff2");
            res.setHeader("Cache-Control", "no-store");
            res.end(state.woff2Buffer);
            return;
          }
        } catch (err) {
          return next(err);
        }
        next();
      });
    },

    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_MODULE_ID;
      if (id === VIRTUAL_CSS_ID) return RESOLVED_VIRTUAL_CSS_ID;
    },

    async load(id) {
      if (id === RESOLVED_VIRTUAL_MODULE_ID) {
        const { encodeMap, fontFamily, className } = await ensureState();
        return `
import "${VIRTUAL_CSS_ID}";

const CIPHER_MAP = ${JSON.stringify(encodeMap)};
export const fontFamily = ${JSON.stringify(fontFamily)};
export const className = ${JSON.stringify(className)};

export function encode(text) {
  if (text == null) return "";
  const input = String(text);
  let output = "";
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    output += CIPHER_MAP[ch] ?? ch;
  }
  return output;
}
`.trim();
      }

      if (id === RESOLVED_VIRTUAL_CSS_ID) {
        const state = await ensureState();
        return state.cssContent;
      }
    },

    async generateBundle() {
      if (this.environment?.name && this.environment.name !== "client") return;
      const { assetFileName, woff2Buffer } = await ensureState();
      this.emitFile({
        type: "asset",
        fileName: assetFileName,
        source: woff2Buffer,
      });
    },
  };
}
