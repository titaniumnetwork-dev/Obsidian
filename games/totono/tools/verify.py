import json, re
from pathlib import Path

KANA = re.compile(r'[\u3040-\u30ff]')
ROOT = Path('build')
report = {}
ok = True

def check(cond, msg):
    global ok
    if not cond:
        ok = False
        print('FAIL:', msg)

for lang in ('ch', 'en', 'ja'):
    d = json.load(open(ROOT / f'story.{lang}.json'))
    scenes = d['scenes']
    texts = sum(1 for s in scenes for e in s['events'] if e[0] == 'text')
    choices = [e for s in scenes for e in s['events'] if e[0] == 'choice']
    opts = [t for c in choices for t, _ in c[1]]
    empty = [t for t in opts if not t.strip()]
    kana_opts = [t for t in opts if KANA.search(t)] if lang != 'ja' else []
    tgts = {g for c in choices for _, g in c[1]}
    missing_tgt = sorted(t for t in tgts if not (ROOT / f'story.{lang}.json').exists() or t not in {s['id'] for s in scenes})
    report[lang] = dict(scenes=len(scenes), texts=texts, choices=len(choices), options=len(opts),
                        empty=len(empty), kana=len(kana_opts), missing_targets=missing_tgt)
    check(len(scenes) == 672, f'{lang}: scene count {len(scenes)}')
    check(not empty, f'{lang}: {len(empty)} empty option texts')
    check(not kana_opts, f'{lang}: {len(kana_opts)} kana option texts')
    check(not missing_tgt, f'{lang}: missing choice targets {missing_tgt[:3]}')

have_img = {p.stem for p in (ROOT / 'img/bg').glob('*.webp')} | {p.stem for p in (ROOT / 'img/char').glob('*.webp')}
def cg_path(ref):
    return ROOT / 'img/cg' / ref[len('cg/'):].replace('.png', '.webp')
missing_cg = set(); bad_pos = set()
missing_img = set(); missing_voice = set(); missing_bgm = set()
for lang in ('ch', 'en', 'ja'):
    d = json.load(open(ROOT / f'story.{lang}.json'))
    for s in d['scenes']:
        for e in s['events']:
            if e[0] == 'cg' and not cg_path(e[1]).exists(): missing_cg.add(e[1])
            elif e[0] == 'char' and e[2] not in ('C', 'L', 'R'): bad_pos.add((s['id'], e[2]))
            elif e[0] in ('bg', 'char') and e[1] not in have_img: missing_img.add(e[1])
            elif e[0] == 'music' and not (ROOT / 'bgm' / f'{e[1]}.ogg').exists(): missing_bgm.add(e[1])
            elif e[0] == 'text' and len(e) > 3 and not (ROOT / f'{e[3]}.ogg').exists(): missing_voice.add(e[3])
missing_video = [v for v in ('op', 'z01', 't01', 't02', 't03', 't04') if not (ROOT / 'video' / (v + '.mp4')).exists()]
missing_se = set()
for lang in ('ch', 'en', 'ja'):
    d = json.load(open(ROOT / f'story.{lang}.json'))
    for s in d['scenes']:
        for e in s['events']:
            if e[0] == 'se' and not (ROOT / 'se' / f'{e[1]}.ogg').exists(): missing_se.add(e[1])
missing_parts = [p.name for p in (ROOT / 'ui/parts').glob('*.webp')]
check(not missing_se, f'missing SE {sorted(missing_se)[:4]}')
check(len(missing_parts) >= 8, 'parts missing')
check(not missing_video, f'missing videos {missing_video}')
report['resources'] = dict(missing_video=missing_video, missing_se=len(missing_se), parts=len(missing_parts), missing_images=sorted(missing_img), missing_cg=len(missing_cg), missing_bgm=sorted(missing_bgm), missing_voices=len(missing_voice))
check(not missing_cg, f'missing CGs {sorted(missing_cg)[:3]}')
check(not bad_pos, f'bad char positions {sorted(bad_pos)[:3]}')
check(len(missing_img) <= 1, f'missing images {sorted(missing_img)}')
check(not missing_bgm, f'missing bgm {sorted(missing_bgm)}')
check(len(missing_voice) == 0, f'{len(missing_voice)} missing voices')

print(json.dumps(report, ensure_ascii=False, indent=1))
print('OK' if ok else 'PROBLEMS')
