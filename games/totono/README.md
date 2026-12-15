# YOU and ME and HER: A Love Story (browser port)

A port of the Nitroplus visual novel to the Obsidian `HTML` game format. This
folder contains the player and the generated script data; the bulky game
assets (about 317 MB) live in the files bucket, not in this repository.

## How it was built

- `tools/npk3.py` unpacks the NPK3 archives (`AES-256-CBC` + `zstd`). The
  Steam key is the second key from OpenMware's `keys.local.txt`.
- `tools/extract_story.py` walks the Squirrel scene bytecode
  (`media/script/nut/*.nut`), keeps its string constants in order, and pairs
  the text with `media/script/lang/ch/*.nut` (the official Chinese script).
  Output: one event stream per scene and language (`story.<lang>.json`):
  `["bg", name]`, `["char", name]`, `["clear"]`, `["music", name]`,
  `["text", speaker, line, voice]`.
- Backgrounds, sprites and event CGs are converted to WebP (quality 82; sprite
  layer 1 of 1..3). Event CGs (`cg/ev|ef|zx|data|mask`) are extracted as their
  own events and rendered on a separate layer. Sprite positions (`C`/`L`/`R`)
  come from the position tokens in the scene constants. Voice lines and BGM
  stay OGG. Short sound effects (`se...`) are extracted as events and played on
  a separate channel. The title screen overlays the original `parts/` props
  (Aoi's phone, the cat) and plays `bgm27` like the original. The title uses the four sky variants with a slow Ken Burns drift (the WMV
  sources decode with artifacts, so stills are safer than looping video).
- WMV content is transcoded to H.264 MP4 and played full screen: the OP
  (`mv_op.wmv`) from the title menu, and the meta-space movie (`mv_z01.wmv`)
  at the start of the `z9101` and `f1112b` scenes through a `["movie", name]`
  event. The NPK reader keeps only `useg` bytes per segment (each segment is
  AES-padded, so the extra padding used to shift every later packet by 12
  bytes and break VC-1 decoding); with that fix the OP decodes cleanly. The
  meta-space movie is mostly white with coloured banding, so it is encoded at
  a low bitrate with a 1.2 sigma blur to hide the source's block edges.

## Publishing (same flow as the other titles)

Obsidian keeps no game files in git: `/api/catalog` reads `catalog.json`
from the R2 bucket `files`, and every game is served from
`/cdn/assets/html/<id>/<assetVer>/`, where `assetVer` is `version ||
internalVersion` from its catalog entry. This entry sets `internalVersion:
"1"` and no `version`, so the tree lands under `/1/`.

    assets/html/5c44ee8e-c8a1-4741-bbe4-69d260cade45/1/index.html
    assets/html/.../1/{app.js,style.css,story.ch.json,story.en.json,story.ja.json}
    assets/html/.../1/img/{bg,char,cg}/*.webp
    assets/html/.../1/voice/<...>.ogg
    assets/html/.../1/{bgm,se}/*.ogg
    assets/html/.../1/{ui,video}/*
    assets/assets/5c44ee8e-c8a1-4741-bbe4-69d260cade45/cover.webp
    assets/assets/5c44ee8e-c8a1-4741-bbe4-69d260cade45/hero.webp
    assets/assets/5c44ee8e-c8a1-4741-bbe4-69d260cade45/icon.webp

### 1. Stage

`tools/package.py` builds that tree from a finished `build/` directory
(what the extractor produces; `dist/` is wiped and rebuilt each run):

    python3 tools/package.py build dist

Expect `7,386 files / 423 MB` for the game plus the three sleeve images.

### 2. Upload

Use `copy`, not `sync`: `dist/assets` only holds this title, so a sync would
delete the other 364 entries from the bucket.

    ID=5c44ee8e-c8a1-4741-bbe4-69d260cade45
    rclone copy dist/assets/html/$ID/1   files:assets/html/$ID/1   --progress
    rclone copy dist/assets/assets/$ID   files:assets/assets/$ID   --progress
    rclone size files:assets/html/$ID/1   # ~423 MiB over 7,386 objects

### 3. Two JSON records

Run these from the repository root (`games/totono/...` paths assume it).
`catalog.json` is a plain array; append the entry, keeping the file an array.
`porters.json` is an object keyed by porter UUID. Neither needs the order of
keys changed:

    rclone copyto files:catalog.json /tmp/catalog.json
    rclone copyto files:porters.json /tmp/porters.json

    python3 -c "import json;p='/tmp/catalog.json';d=json.load(open(p));d+=[json.load(open('games/totono/catalog-entry.json'))];json.dump(d,open(p,'w'),ensure_ascii=False,indent=2)"

    python3 -c "import json;p='/tmp/porters.json';d=json.load(open(p));d.update(json.load(open('games/totono/porters-entry.json')));json.dump(d,open(p,'w'),ensure_ascii=False,indent=2)"

    rclone copyto /tmp/catalog.json files:catalog.json
    rclone copyto /tmp/porters.json files:porters.json

The `porter` UUID in the catalog entry must exist in `porters.json`, or the
porter page shows a gap; `porters-entry.json` carries the matching record.

### 4. Check it

    curl -sI .../cdn/assets/html/$ID/1/index.html     # 200
    curl -sI .../cdn/assets/assets/$ID/cover.webp     # 200
    curl -s  .../api/catalog | grep $ID               # one record

`/api/catalog` is cached at the edge; if the title does not show up right
away, wait a minute rather than re-uploading.

What is committed here is the player, the extractor, `package.py` and this
doc — never the 423 MB of assets, which is what makes the port reviewable.

## Artwork

Three files go to `assets/assets/<id>/`, which is where the shell reads them:

| file | size | used by |
| --- | --- | --- |
| `cover.webp` | 864×1296 (2:3) | store card, homepage tiles |
| `hero.webp` | 1920×1080 | `/store` featured carousel backdrop, library row |
| `icon.webp` | 512×512 | square icon in the library list and sidebar |

All three are composited from the game's own material, so nothing external is
licensed in: the night rooftop painting from `cg.npk` (`bg010210_3`), a light
star pass, the two heroines' standing sprites from `cg/st/1`, and the English
title logo (`ui/logo_en.webp`). The English wording is deliberate — the store's
audience reads English first.

## Known limitations

- 91 choice points are extracted from the scene bytecode (`SetChoiceN` /
  `WaitChoiceN` / `GameName` targets) and rendered as a choice panel; picking an
  option jumps to its target scene. The operator stream itself is not fully
  decoded, so the extractor uses the order of string constants per function.
- All three script files now cover all 672 scenes: scenes without a `lang/en`
  or `lang/ch` entry fall back to the Japanese text from the scene bytecode.
- Scenes with no dialogue (pure staging scripts) are skipped automatically.
- 442 voice lines referenced by the scripts have no file in `voice.npk`; they
  point at a short placeholder so the player does not stall.
- 434 of the 6,167 voice lines referenced by the scripts have no matching
  `.ogg` in `voice.npk` (mostly `c71`, `a72`, `e22`); those lines play silently.
- Sprite layers 1..3 have the same dimensions; layer 1 is used.
- The port needs a non-secure-context fallback for `caches` only on plain
  HTTP LAN origins; HTTPS or localhost works as-is.
