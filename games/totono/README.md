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
  sources decode with artifacts, so stills are safer than looping video) and the OP (`mv_op.wmv`) is transcoded to H.264 MP4; the VC-1 source decodes
  with heavy artifacts, so the OP ships as a music-backed still sequence built
  from clean frames instead of a noisy stream.

## Deployed layout

    assets/html/<game-id>/1/index.html
    assets/html/<game-id>/1/app.js
    assets/html/<game-id>/1/style.css
    assets/html/<game-id>/1/story.{ch,en,ja}.json
    assets/html/<game-id>/1/img/{bg,char}/*.webp
    assets/html/<game-id>/1/voice/<...>.ogg
    assets/html/<game-id>/1/bgm/*.ogg
    assets/html/<game-id>/1/ui/*.webp
    assets/html/<game-id>/1/video/*.mp4
    assets/assets/<game-id>/icon.webp
    assets/assets/<game-id>/cover.webp

`/api/catalog` entry: see `catalog-entry.json`.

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
