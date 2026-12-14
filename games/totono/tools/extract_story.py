import re, json, struct, sys
from pathlib import Path

BASE = Path('script_out/media/script')
M = b'\x10\x00\x00\x08'

def strings_of(path):
    b = path.read_bytes()
    out = []; i = 0
    while True:
        j = b.find(M, i)
        if j < 0: break
        n = struct.unpack_from('<I', b, j+4)[0]
        if 0 < n <= 20000:
            raw = b[j+8:j+8+n]
            try:
                s = raw.decode('utf-8')
            except UnicodeDecodeError:
                s = None
            if s is not None:
                out.append((j, s))
        i = j + 4
    return out

VOICE_RE = re.compile(r"<voice[^>]*src='([^']+)'[^>]*>")
TAG_RE = re.compile(r'<[^>]+>')

def parse_text(s):
    t = s.strip('\r\n')
    if not t: return None
    name = None; voice = None
    m = VOICE_RE.search(t)
    if m: voice = m.group(1)
    if '//【' in t:
        mm = re.search(r'//【([^】]+)】', t)
        if mm:
            name = mm.group(1)
            if name.startswith('nw'): name = name[2:]
        t = t.split('】', 1)[1]
    t = VOICE_RE.sub('', t)
    t = TAG_RE.sub('', t)
    t = t.strip('\r\n\u3000 ')
    if not t: return None
    # skip pure ascii command-ish lines
    return {'name': name, 'text': t, 'voice': voice}

RES = [
    ('bg', re.compile(r'^bg\d{6}[0-9A-Za-z_]*[^\x00-\x1f]*$')),
    ('char', re.compile(r'^(?:bu|st|fu)[^\x00-\x1f]{2,60}$')),
    ('music', re.compile(r'^bgm\d+[0-9A-Za-z_]*$')),
]
CMD_CLEAR = {'DeleteAllSt', 'FadeDelete', 'DeleteSt'}

def scene_events(sid):
    nut = BASE/'nut'/f'{sid}.nut'
    ch = BASE/'lang'/'ch'/f'{sid}.nut'
    if not nut.exists() or not ch.exists():
        return None
    nut_s = strings_of(nut)
    ch_s = strings_of(ch)
    nut_texts = [(off, parse_text(s)) for off, s in nut_s if s.startswith('\r\n')]
    nut_texts = [(o, t) for o, t in nut_texts if t]
    ch_texts = [(o, parse_text(s)) for o, s in ch_s if s.startswith('\r\n')]
    ch_texts = [t for o, t in ch_texts if t]
    if not ch_texts: return None
    # anchors for resource events
    anchors = [o for o, _ in nut_texts]
    events = []
    ri = 0
    used = set()
    for off, s in nut_s:
        kind = None
        for k, rx in RES:
            if rx.match(s):
                kind = k; break
        if s in CMD_CLEAR:
            kind = 'clear'
        if not kind:
            continue
        # find insertion index: number of text anchors before this offset
        while ri < len(anchors) and anchors[ri] < off:
            ri += 1
        idx = min(ri, len(ch_texts))
        if kind == 'clear':
            events.append((idx, ['clear']))
        else:
            events.append((idx, [kind, s]))
    # texts
    for i, t in enumerate(ch_texts):
        ev = ['text', t['name'] or '', t['text']]
        if t['voice']:
            ev.append(t['voice'])
        events.append((i, ev))
    events.sort(key=lambda x: (x[0], 0 if x[1][0] != 'text' else 1))
    return {'id': sid, 'events': [e for _, e in events]}

if __name__ == '__main__':
    if len(sys.argv) > 1:
        print(json.dumps(scene_events(sys.argv[1]), ensure_ascii=False, indent=1)[:4000])
    else:
        scenes = []
        for f in sorted((BASE/'nut').glob('*.nut')):
            e = scene_events(f.stem)
            if e: scenes.append(e)
        Path('story.json').write_text(json.dumps({'scenes': scenes}, ensure_ascii=False))
        print('scenes', len(scenes), 'events', sum(len(s['events']) for s in scenes))
