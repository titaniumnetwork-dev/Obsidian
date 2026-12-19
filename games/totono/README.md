# YOU and ME and HER: A Love Story

A port of the Nitroplus visual novel, in the same `HTML` shape as the other
titles. The game itself is not in this repo: the player, the two extractors and
`package.py` are here, the 423 MB of art, voice and video go to R2.

## How it was made

- `tools/npk3.py` unpacks NPK3 (`AES-256-CBC` per segment, zstd when
  `size < useg`). Only `useg` bytes of a segment are real; reading `size`
  shifted every later ASF packet and the bundled WMV decoded with green blocks.
- `tools/extract_story.py` reads the Squirrel scene scripts and pairs their
  string constants with `media/script/lang/{ch,en,ja}`, giving one event stream
  per scene in `story.<lang>.json`: `bg`, `char`, `cg`, `music`, `se`,
  `movie`, `text`, `choice`.
- Art is WebP (q82), voice and BGM stay OGG, the OP and the story movie are
  H.264 MP4.

The choice operator stream is not fully decoded, so options come from the order
of string constants. A few voice lines referenced by the scripts have no file
in `voice.npk` and play a short placeholder.

## Publishing

`assetVer` is `version || internalVersion`, and the entry sets
`internalVersion: "1"`, so the tree lands under `/1/`.

    python3 tools/package.py build dist     # 7,389 files, 423 MB
    ID=5c44ee8e-c8a1-4741-bbe4-69d260cade45
    rclone copy dist/assets/html/$ID/1 files:assets/html/$ID/1 --progress
    rclone copy dist/assets/assets/$ID files:assets/assets/$ID --progress

`copy`, not `sync`: the bucket holds the other titles too.

Then append `catalog-entry.json` to `catalog.json`, add `porters-entry.json`
to `porters.json` (keyed by porter UUID), and upload both:

    ID=5c44ee8e-c8a1-4741-bbe4-69d260cade45
    rclone copyto files:catalog.json /tmp/catalog.json
    rclone copyto files:porters.json /tmp/porters.json
    python3 -c "import json;p='/tmp/catalog.json';d=json.load(open(p));d+=[json.load(open('games/totono/catalog-entry.json'))];json.dump(d,open(p,'w'),ensure_ascii=False,indent=2)"
    python3 -c "import json;p='/tmp/porters.json';d=json.load(open(p));d.update(json.load(open('games/totono/porters-entry.json')));json.dump(d,open(p,'w'),ensure_ascii=False,indent=2)"
    rclone copyto /tmp/catalog.json files:catalog.json
    rclone copyto /tmp/porters.json files:porters.json

## Artwork

`cover.webp` (2:3), `hero.webp` (16:9) and `icon.webp` (square), in
`assets/assets/<id>/`. All three are composited from the game's own material
(the night rooftop background, the two standing sprites, the English title
logo), so no outside art is used.
