const $ = (id) => document.getElementById(id);
const enc = encodeURIComponent;
const S = { data: null, si: 0, ei: 0, bg: '', char: '', music: '', auto: false, typing: false, timer: null, voice: null, bgm: null };

const bgEl = $('bg'), charEl = $('char'), nameEl = $('name'), textEl = $('text'), boxEl = $('textbox'), hintEl = $('hint');

function imgUrl(kind, name) { return `img/${kind}/${enc(name)}.webp`; }
function voiceUrl(v) { return `${enc(v)}.ogg`; }

function setBg(name) {
  if (S.bg === name || !name) return;
  S.bg = name;
  bgEl.classList.remove('on');
  const im = new Image();
  im.onload = () => { bgEl.src = im.src; bgEl.classList.add('on'); };
  im.src = imgUrl('bg', name);
}

function setChar(name) {
  if (S.char === name) return;
  S.char = name;
  charEl.classList.remove('on');
  const im = new Image();
  im.onload = () => { charEl.src = im.src; charEl.classList.add('on'); };
  im.src = imgUrl('char', name);
}

function clearChar() {
  S.char = '';
  charEl.classList.remove('on');
}

function setMusic(name) {
  if (S.music === name) return;
  S.music = name;
  if (S.bgm) { S.bgm.pause(); S.bgm = null; }
  if (!name) return;
  const a = new Audio(`bgm/${enc(name)}.ogg`);
  a.loop = true; a.volume = 0.32;
  a.play().catch(() => {});
  S.bgm = a;
}

function apply(e) {
  switch (e[0]) {
    case 'bg': if (e[1]) setBg(e[1]); break;
    case 'char': if (e[1]) setChar(e[1]); break;
    case 'clear': clearChar(); break;
    case 'music': setMusic(e[1]); break;
  }
}

function showText(e, replay) {
  const name = e[1] || '';
  const text = e[2] || '';
  const voice = e[3] || '';
  S.text = text;
  nameEl.textContent = name;
  textEl.textContent = '';
  hintEl.style.visibility = 'hidden';
  S.typing = true;
  let i = 0;
  clearInterval(S.timer);
  const step = () => {
    i += 1;
    textEl.textContent = text.slice(0, i);
    if (i >= text.length) finishTyping(text);
  };
  S.timer = setInterval(step, 18);
  step();
  if (!replay) {
    save();
    if (voice) playVoice(voice); else if (S.auto) scheduleAuto(text.length * 55 + 700);
  }
}

function finishTyping(text) {
  clearInterval(S.timer);
  S.typing = false;
  textEl.textContent = text ?? S.text ?? '';
  hintEl.style.visibility = 'visible';
}

function playVoice(v) {
  if (S.voice) { S.voice.pause(); S.voice = null; }
  const a = new Audio(voiceUrl(v));
  a.onended = () => { if (S.auto) scheduleAuto(500); };
  a.onerror = () => { if (S.auto) scheduleAuto(900); };
  a.play().catch(() => {});
  S.voice = a;
}

function scheduleAuto(ms) {
  if (S.autoTimer) clearTimeout(S.autoTimer);
  S.autoTimer = setTimeout(() => { if (S.auto) next(); }, ms);
}

function next() {
  if (S.typing) { finishTyping(); return; }
  const sc = S.data.scenes[S.si];
  if (!sc) return;
  while (S.ei < sc.events.length) {
    const e = sc.events[S.ei++];
    if (e[0] === 'text') { showText(e); return; }
    apply(e);
  }
  goNextScene();
}

function goNextScene() {
  if (S.si + 1 >= S.data.scenes.length) { $('end').hidden = false; return; }
  $('fade').classList.add('on');
  setTimeout(() => {
    S.si += 1; S.ei = 0;
    const sc = S.data.scenes[S.si];
    while (sc && S.ei < sc.events.length) {
      const e = sc.events[S.ei++];
      if (e[0] === 'text') { showText(e); break; }
      apply(e);
    }
    $('fade').classList.remove('on');
  }, 320);
}

function save() {
  try { localStorage.setItem('totono', JSON.stringify({ si: S.si, ei: S.ei })); } catch (e) {}
}
function loadSave() {
  try { return JSON.parse(localStorage.getItem('totono') || 'null'); } catch (e) { return null; }
}

function restore(sv) {
  S.si = sv.si; S.ei = 0; S.bg = ''; S.char = ''; S.music = '';
  bgEl.classList.remove('on'); charEl.classList.remove('on');
  const sc = S.data.scenes[S.si];
  if (!sc) { next(); return; }
  let last = null;
  while (S.ei < sv.ei && S.ei < sc.events.length) {
    const e = sc.events[S.ei++];
    if (e[0] === 'text') last = e; else apply(e);
  }
  if (last) showText(last, true); else next();
}

function toggleAuto() {
  S.auto = !S.auto;
  $('auto').classList.toggle('on', S.auto);
  if (S.auto && !S.typing) scheduleAuto(1200);
}

function start(sv) {
  $('title').hidden = true;
  boxEl.hidden = false;
  if (sv) restore(sv); else { reset(); next(); }
}
function reset() {
  S.si = 0; S.ei = 0; S.bg = ''; S.char = ''; S.music = '';
  bgEl.classList.remove('on'); charEl.classList.remove('on');
  if (S.bgm) { S.bgm.pause(); S.bgm = null; }
}

document.body.addEventListener('click', (e) => {
  if ($('title').hidden === false) return;
  if (e.target.closest('#hud')) return;
  next();
});
document.addEventListener('keydown', (e) => {
  if (![' ', 'Enter', 'ArrowRight'].includes(e.key) && e.code !== 'Space') {
    if (e.key === 'a' || e.key === 'A') toggleAuto();
    return;
  }
  e.preventDefault();
  if (!$('title').hidden) return;
  next();
});
$('auto').onclick = (e) => { e.stopPropagation(); toggleAuto(); };
$('fs').onclick = (e) => { e.stopPropagation(); document.documentElement.requestFullscreen?.().catch(() => {}); };
$('menu').onclick = (e) => { e.stopPropagation(); $('title').hidden = false; $('continue').disabled = !loadSave(); };

(async function boot() {
  S.data = await (await fetch('story.json')).json();
  const sv = loadSave();
  $('continue').disabled = !sv;
  $('continue').onclick = (e) => { e.stopPropagation(); start(loadSave()); };
  $('newgame').onclick = (e) => { e.stopPropagation(); start(null); };
})();
