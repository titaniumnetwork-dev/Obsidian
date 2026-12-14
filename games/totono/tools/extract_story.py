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
    name = None; voice = None
    m = VOICE_RE.search(t)
    if m: voice = m.group(1)
    if '//【' in t:
        mm = re.search(r'//【([^】]+)】', t)
        if mm:
            name = mm.group(1)
            if name.startswith('nw'): name = name[2:]
        t = t.split('】', 1)[1]
    t = VOICE_RE.sub('', t); t = TAG_RE.sub('', t)
    t = t.strip('\r\n\u3000 ')
    if not t: return None
    return {'name': name, 'text': t, 'voice': voice}

def scene_events(sid, lang):
    nut = BASE/'nut'/f'{sid}.nut'
    if not nut.exists(): return None
    nut_s = strings_of(nut)
    anchors = []
    res_events = []
    ri = 0
    for off, s in nut_s:
        if s.startswith('\r\n'):
            if parse_text(s): anchors.append(off)
            continue
        kind = None
        for k, rx in RES:
            if rx.match(s): kind = k; break
        if s in CMD_CLEAR: kind = 'clear'
        if not kind: continue
        while ri < len(anchors) and anchors[ri] < off: ri += 1
        res_events.append((ri, ['clear'] if kind == 'clear' else [kind, s]))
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
        return {'id': sid, 'events': events}
    src = BASE/'lang'/lang/f'{sid}.nut'
    if not src.exists(): return None
    texts = []
    for off, s in strings_of(src):
        if s.startswith('\r\n'):
            t = parse_text(s)
            if t: texts.append(t)
    if not texts: return None
    events = []
    ri = 0
    for idx, t in enumerate(texts):
        while ri < len(res_events) and res_events[ri][0] <= idx:
            events.append(res_events[ri][1]); ri += 1
        ev = ['text', t['name'] or '', t['text']]
        if t['voice']: ev.append(t['voice'])
        events.append(ev)
    for _, ev in res_events[ri:]: events.append(ev)
    return {'id': sid, 'events': events}

def build(lang, out):
    scenes = []
    for f in sorted((BASE/'nut').glob('*.nut')):
        e = scene_events(f.stem, lang)
        if e: scenes.append(e)
    Path(out).write_text(json.dumps({'lang': lang, 'scenes': scenes}, ensure_ascii=False))
    print(lang, 'scenes', len(scenes), 'events', sum(len(s['events']) for s in scenes), 'MB', round(Path(out).stat().st_size/1e6,2))

if __name__ == '__main__':
    for lang, out in [('ch','build/story.ch.json'),('en','build/story.en.json'),('ja','build/story.ja.json')]:
        build(lang, out)
