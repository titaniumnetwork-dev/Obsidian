import re, json, struct, sys
from pathlib import Path

BASE = Path('script_out/media/script')
M = b'\x10\x00\x00\x08'
VOICE_RE = re.compile(r"<voice[^>]*src='([^']+)'[^>]*>")
TAG_RE = re.compile(r'<[^>]+>')
RES = [
    ('bg', re.compile(r'^bg\d{6}[0-9A-Za-z_]*[^\x00-\x1f]*$')),
    ('char', re.compile(r'^(?:bu|st|fu)[\u3040-\u30ff\u4e00-\u9fff][^\x00-\x1f]{1,60}$')),
    ('music', re.compile(r'^bgm\d+[0-9A-Za-z_]*$')),
]
CMD_CLEAR = {'DeleteAllSt', 'FadeDelete', 'DeleteSt'}

def strings_of(path):
    b = path.read_bytes(); out = []; i = 0
    while True:
        j = b.find(M, i)
        if j < 0: break
        n = struct.unpack_from('<I', b, j+4)[0]
        if 0 < n <= 20000:
            try: s = b[j+8:j+8+n].decode('utf-8')
            except UnicodeDecodeError: s = None
            if s is not None: out.append((j, s))
        i = j + 4
    return out

def parse_text(s):
    t = s.strip('\r\n')
    if not t: return None
    lines = []
    for ln in t.split('\r\n'):
        x = ln.strip()
        if x.startswith('//'):
            x = x[2:].lstrip()
        if x.startswith('{') and x.endswith('}'):
            continue
        if x:
            lines.append(x)
    if not lines: return None
    name = None; voice = None
    t = '\n'.join(lines)
    m = VOICE_RE.search(t)
    if m: voice = m.group(1)
    mm = re.search(r'【([^】]+)】', t)
    if mm:
        name = mm.group(1)
        if name.startswith('nw'): name = name[2:]
        t = t.split('】', 1)[1]
    t = VOICE_RE.sub('', t); t = TAG_RE.sub('', t)
    t = t.strip('\r\n\u3000 ')
    if not t: return None
    return {'name': name, 'text': t, 'voice': voice}

def parse_choice(ss):
    for i, (o, s) in enumerate(ss):
        m = re.match(r'SetChoice(\d+)$', s)
        if m:
            n = int(m.group(1))
        elif s == 'SetFinalChoice':
            n = 2
        else:
            continue
        if n == 0: continue
        texts = []; j = i + 1
        while j < len(ss) and len(texts) < n:
            t = ss[j][1]
            if t.endswith('.nut') or re.match(r'^[A-Za-z_][A-Za-z0-9_]*$', t): break
            texts.append(t); j += 1
        win = ss[max(0, i - 20):i + 120]
        targets = []
        for oo, tt in win:
            if tt.endswith('.nut'):
                tgt = tt[:-4]
                if '/' not in tgt and tgt not in targets: targets.append(tgt)
        if len(targets) >= 1:
            k = min(n, len(targets))
            return [{'text': texts[x] if x < len(texts) else '', 'target': targets[x]} for x in range(k)]
    return None


def scene_events(sid, lang):
    nut = BASE/'nut'/f'{sid}.nut'
    if not nut.exists(): return None
    nut_s = strings_of(nut)
    anchors = []
    res_events = []
    ri = 0
    last_pos = 'C'
    for off, s in nut_s:
        if s.startswith('\r\n'):
            if parse_text(s): anchors.append(off)
            continue
        if s in ('C', 'Center'): last_pos = 'C'
        elif s in ('L', 'ML', 'CL'): last_pos = 'L'
        elif s in ('R', 'MR', 'CR'): last_pos = 'R'
        if re.match(r'^se[^\x00-\x1f]{2,60}$', s) and '=' not in s and s not in ('select', 'setDisused'):
            while ri < len(anchors) and anchors[ri] < off: ri += 1
            res_events.append((ri, ['se', s])); continue
        if re.match(r'^cg/(ev|ef|zx|data|mask)/.*\.png$', s):
            while ri < len(anchors) and anchors[ri] < off: ri += 1
            res_events.append((ri, ['cg', s])); continue
        kind = None
        for k, rx in RES:
            if rx.match(s): kind = k; break
        if s in CMD_CLEAR: kind = 'clear'
        if not kind: continue
        while ri < len(anchors) and anchors[ri] < off: ri += 1
        if kind == 'char':
            res_events.append((ri, ['char', s, last_pos]))
        else:
            res_events.append((ri, ['clear'] if kind == 'clear' else [kind, s]))
    choice = parse_choice([(o, x) for o, x in nut_s if not x.startswith('\r\n')])
    if lang == 'ja':
        texts = [parse_text(s) for off, s in nut_s if s.startswith('\r\n')]
        texts = [t for t in texts if t]
        events = []
        ti = 0; ai = 0
        for off, s in nut_s:
            while ai < len(res_events) and res_events[ai][0] <= ti:
                events.append(res_events[ai][1]); ai += 1
            if s.startswith('\r\n'):
                t = parse_text(s)
                if t:
                    ev = ['text', t['name'] or '', t['text']]
                    if t['voice']: ev.append(t['voice'])
                    events.append(ev); ti += 1
        for _, ev in res_events[ai:]: events.append(ev)
        if choice:
            names = {'ch': '选项', 'en': 'Choice', 'ja': '選択肢'}; nn = names.get(lang, 'Choice')
            for ci, c in enumerate(choice):
                if not c['text'].strip(): c['text'] = f'{nn} {ci + 1}'
            events.append(['choice', [[c['text'], c['target']] for c in choice]])
        return {'id': sid, 'events': events}
    src = BASE/'lang'/lang/f'{sid}.nut'
    if not src.exists(): return None
    texts = []
    lang_s = strings_of(src)
    for off, s in lang_s:
        if s.startswith('\r\n'):
            t = parse_text(s)
            if t: texts.append(t)
    opt_trans = []
    for oi, (oo, os) in enumerate(lang_s):
        if re.match(r'^\d+_\d+$', os):
            for j in range(oi + 1, min(len(lang_s), oi + 4)):
                tt = parse_text(lang_s[j][1])
                if tt: opt_trans.append(tt['text']); break
    if choice:
        for ci, c in enumerate(choice):
            if not c['text'].strip() and ci < len(opt_trans):
                c['text'] = opt_trans[ci]
            elif ci < len(opt_trans) and c['text'] != opt_trans[ci]:
                c['text'] = opt_trans[ci]
    if not texts and not choice: return None
    events = []
    ri = 0
    for idx, t in enumerate(texts):
        while ri < len(res_events) and res_events[ri][0] <= idx:
            events.append(res_events[ri][1]); ri += 1
        ev = ['text', t['name'] or '', t['text']]
        if t['voice']: ev.append(t['voice'])
        events.append(ev)
    for _, ev in res_events[ri:]: events.append(ev)
    if choice:
        names = {'ch': '选项', 'en': 'Choice', 'ja': '選択肢'}; nn = names.get(lang, 'Choice')
        for ci, c in enumerate(choice):
            if not c['text'].strip(): c['text'] = f'{nn} {ci + 1}'
        events.append(['choice', [[c['text'], c['target']] for c in choice]])
    return {'id': sid, 'events': events}

_ja_cache = {}

# Scene movies are played from WMV-derived mp4 files; they are triggered in
# bytecode (CreateMovieSP / CreateOPMovieSPvol) and carry no string constant,
# so the mapping is kept here.
MOVIES = {'z9101': 'z01', 'f1112b': 'z01'}

def build(lang, out):
    scenes = []
    for f in sorted((BASE/'nut').glob('*.nut')):
        e = scene_events(f.stem, lang)
        if not e and lang != 'ja':
            if f.stem not in _ja_cache:
                _ja_cache[f.stem] = scene_events(f.stem, 'ja')
            e = _ja_cache[f.stem]
        if e:
            if f.stem in MOVIES: e['events'].insert(0, ['movie', MOVIES[f.stem]])
            scenes.append(e)
    Path(out).write_text(json.dumps({'lang': lang, 'scenes': scenes}, ensure_ascii=False))
    print(lang, 'scenes', len(scenes), 'events', sum(len(s['events']) for s in scenes), 'MB', round(Path(out).stat().st_size/1e6,2))

if __name__ == '__main__':
    for lang, out in [('ch','build/story.ch.json'),('en','build/story.en.json'),('ja','build/story.ja.json')]:
        build(lang, out)
