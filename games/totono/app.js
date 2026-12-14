const $ = (id) => document.getElementById(id);
const enc = encodeURIComponent;
const SET_KEY = 'totono.settings';
const SAVE_KEY = 'totono';
const QUICK_KEY = 'totono.quick';
const SPEED_MS = { slow: 38, normal: 16, fast: 6, instant: 0 };
const AUTO_MS = { slow: 2400, normal: 1300, fast: 700 };
const SUBS = { ch: 'A Love Story · 浏览器移植版', en: 'A Love Story · browser port', ja: 'A Love Story · ブラウザ移植版' };

const SET = { lang: 'ch', textSpeed: 'normal', autoSpeed: 'normal', bgm: 0.32, voice: 1.0 };
const S = {
  data: null, cache: {}, si: 0, ei: 0, sceneId: '', textIndex: 0,
  bg: '', char: '', music: '', auto: false, typing: false,
  timer: null, autoTimer: null, voice: null, bgm: null, text: '',
};
let HISTORY = [];

const bgEl = $('bg'), charEl = $('char'), nameEl = $('name'), textEl = $('text'), boxEl = $('textbox'), hintEl = $('hint');
const inGame = () => $('title').hidden === true;
const anyOverlay = () => $('settings').hidden === false || $('backlog').hidden === false;

function imgUrl(kind, name) { return `img/${kind}/${enc(name)}.webp`; }

function loadSettings() {
  try { const s = JSON.parse(localStorage.getItem(SET_KEY) || 'null'); if (s && typeof s === 'object') Object.assign(SET, s); } catch (e) {}
}
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ sceneId: S.sceneId, textIndex: S.textIndex })); } catch (e) {} }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function quickSave() { try { localStorage.setItem(QUICK_KEY, JSON.stringify({ sceneId: S.sceneId, textIndex: S.textIndex })); } catch (e) {} toast('快速保存完成'); }
function quickLoad() {
  try {
    const s = JSON.parse(localStorage.getItem(QUICK_KEY) || 'null');
    if (!s) return toast('没有快速存档');
    if (!inGame()) { $('title').hidden = true; boxEl.hidden = false; $('hud').hidden = false; }
    jumpTo(s.sceneId, s.textIndex);
  } catch (e) {}
}

let toastTimer = null;
function toast(msg) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);background:#f7f5f0;color:#141414;border:2px solid #141414;padding:6px 14px;font-size:13px;z-index:40';
  t.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 1400);
}

async function loadStory(lang) {
  if (S.cache[lang]) { S.data = S.cache[lang]; return; }
  const r = await fetch(`story.${lang}.json`);
  if (!r.ok) throw new Error('story missing');
  const d = await r.json();
  S.cache[lang] = d; S.data = d;
}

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
function clearChar() { S.char = ''; charEl.classList.remove('on'); }
function setMusic(name) {
  if (S.music === name) return;
  S.music = name;
  if (S.bgm) { S.bgm.pause(); S.bgm = null; }
  if (!name) return;
  const a = new Audio(`bgm/${enc(name)}.ogg`);
  a.loop = true; a.volume = SET.bgm;
  a.play().catch(() => {});
  S.bgm = a;
}
function applyVolume() { if (S.bgm) S.bgm.volume = SET.bgm; if (S.voice) S.voice.volume = SET.voice; }

function apply(e) {
  switch (e[0]) {
    case 'bg': if (e[1]) setBg(e[1]); break;
    case 'char': if (e[1]) setChar(e[1]); break;
    case 'clear': clearChar(); break;
    case 'music': setMusic(e[1]); break;
  }
}

function showText(e, replay) {
  const name = e[1] || '', text = e[2] || '', voice = e[3] || '';
  S.text = text;
  nameEl.textContent = name;
  textEl.textContent = '';
  hintEl.style.visibility = 'hidden';
  if (!replay) { HISTORY.push({ name, text }); if (HISTORY.length > 200) HISTORY.shift(); }
  S.typing = true;
  clearInterval(S.timer);
  const ms = SPEED_MS[SET.textSpeed] ?? 16;
  if (ms === 0) { S.typing = false; textEl.textContent = text; hintEl.style.visibility = 'visible'; }
  else {
    let i = 0;
    S.timer = setInterval(() => {
      i += 1; textEl.textContent = text.slice(0, i);
      if (i >= text.length) finishTyping(text);
    }, ms);
  }
  if (!replay) {
    save();
    if (voice) playVoice(voice);
    else if (S.auto) scheduleAuto(text.length * 45 + AUTO_MS[SET.autoSpeed] * 0.4);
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
  const a = new Audio(encodeURI(v) + '.ogg');
  a.volume = SET.voice;
  a.onended = () => { if (S.auto) scheduleAuto(500); };
  a.onerror = () => { if (S.auto) scheduleAuto(900); };
  a.play().catch(() => { if (S.auto) scheduleAuto(900); });
  S.voice = a;
}

function scheduleAuto(ms) {
  clearTimeout(S.autoTimer);
  S.autoTimer = setTimeout(() => { if (S.auto) next(); }, ms);
}

function next() {
  if (S.typing) { finishTyping(); return; }
  const sc = S.data && S.data.scenes[S.si];
  if (!sc) return;
  while (S.ei < sc.events.length) {
    const e = sc.events[S.ei++];
    if (e[0] === 'text') { S.sceneId = sc.id; S.textIndex += 1; showText(e); return; }
    apply(e);
  }
  goNextScene();
}

function goNextScene() {
  if (S.si + 1 >= S.data.scenes.length) { $('end').hidden = false; return; }
  $('fade').classList.add('on');
  setTimeout(() => {
    S.si += 1; S.ei = 0; S.textIndex = 0;
    const sc = S.data.scenes[S.si];
    while (sc && S.ei < sc.events.length) {
      const e = sc.events[S.ei++];
      if (e[0] === 'text') { S.sceneId = sc.id; S.textIndex += 1; showText(e); break; }
      apply(e);
    }
    $('fade').classList.remove('on');
  }, 320);
}

function resetStage() {
  S.bg = ''; S.char = ''; S.music = '';
  bgEl.classList.remove('on'); charEl.classList.remove('on');
  if (S.bgm) { S.bgm.pause(); S.bgm = null; }
}

function jumpTo(sceneId, textIndex) {
  const si = S.data.scenes.findIndex((s) => s.id === sceneId);
  if (si < 0) { S.si = 0; S.ei = 0; S.textIndex = 0; resetStage(); next(); return; }
  S.si = si; S.ei = 0; S.textIndex = 0; resetStage();
  const sc = S.data.scenes[si];
  let count = 0, last = null;
  while (S.ei < sc.events.length) {
    const e = sc.events[S.ei++];
    if (e[0] === 'text') { count += 1; last = e; if (count >= textIndex) break; }
    else apply(e);
  }
  S.sceneId = sc.id; S.textIndex = Math.max(1, count);
  if (last) showText(last, true); else next();
}

function enterGame() {
  $('title').hidden = true; $('end').hidden = true;
  boxEl.hidden = false; $('hud').hidden = false;
}
function start(saveData) {
  enterGame();
  if (saveData) jumpTo(saveData.sceneId, saveData.textIndex);
  else { S.si = 0; S.ei = 0; S.textIndex = 0; S.sceneId = ''; HISTORY = []; resetStage(); next(); }
}

function toggleAuto() {
  S.auto = !S.auto;
  const b = document.querySelector('#hud [data-act="hskip"]');
  if (b) b.classList.toggle('on', S.auto);
  if (S.auto && !S.typing) scheduleAuto(AUTO_MS[SET.autoSpeed]);
}

function openSettings() { clearTimeout(S.autoTimer); $('settings').hidden = false; syncSettingsUI(); }
function closeSettings() { $('settings').hidden = true; if (S.auto && !S.typing) scheduleAuto(AUTO_MS[SET.autoSpeed]); }

function openBacklog() {
  const list = $('blogList'); list.innerHTML = '';
  for (const h of HISTORY.slice(-120)) {
    const d = document.createElement('div');
    if (h.name) { const w = document.createElement('span'); w.className = 'who'; w.textContent = h.name; d.appendChild(w); }
    const t = document.createElement('span'); t.textContent = h.text; d.appendChild(t);
    list.appendChild(d);
  }
  $('backlog').hidden = false;
  list.scrollTop = list.scrollHeight;
}
function closeBacklog() { $('backlog').hidden = true; }

function syncSettingsUI() {
  for (const b of $('langSeg').querySelectorAll('button')) b.classList.toggle('on', b.dataset.lang === SET.lang);
  for (const b of $('speedSeg').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === SET.textSpeed);
  for (const b of $('autoSeg').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === SET.autoSpeed);
  $('bgmVol').value = SET.bgm; $('voiceVol').value = SET.voice;
  updateTitleButtons();
}

function updateTitleButtons() {
  const loadBtn = document.querySelector('#title .native[data-act="load"]');
  const img = loadBtn && loadBtn.querySelector('img');
  const has = !!loadSave();
  if (img) img.classList.toggle('ro', !has);
  if (loadBtn) loadBtn.classList.toggle('disabled', !has);
}

async function setLang(lang) {
  if (lang === SET.lang && S.data) return;
  SET.lang = lang; saveSettings(); syncSettingsUI();
  const active = inGame() && S.sceneId;
  const fallbackSi = S.si;
  await loadStory(lang);
  if (!active) return;
  if (S.data.scenes.some((s) => s.id === S.sceneId)) jumpTo(S.sceneId, S.textIndex);
  else { S.si = Math.min(fallbackSi, S.data.scenes.length - 1); S.ei = 0; S.textIndex = 0; resetStage(); next(); }
}

function wireSettings() {
  $('langSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setLang(b.dataset.lang).catch(() => {}); });
  $('speedSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { SET.textSpeed = b.dataset.v; saveSettings(); syncSettingsUI(); } });
  $('autoSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { SET.autoSpeed = b.dataset.v; saveSettings(); syncSettingsUI(); } });
  $('bgmVol').oninput = (e) => { SET.bgm = Number(e.target.value); saveSettings(); applyVolume(); };
  $('voiceVol').oninput = (e) => { SET.voice = Number(e.target.value); saveSettings(); applyVolume(); };
  $('closeSettings').onclick = closeSettings;
  $('toTitle').onclick = () => { closeSettings(); $('title').hidden = false; $('hud').hidden = true; boxEl.hidden = true; };
  $('clearSave').onclick = () => {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(QUICK_KEY); } catch (e) {}
    updateTitleButtons(); toast('已清除存档');
  };
  $('closeBacklog').onclick = closeBacklog;
}

document.body.addEventListener('click', (e) => {
  if (!inGame() || anyOverlay()) return;
  if (e.target.closest('#hud')) return;
  next();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('settings').hidden === false) closeSettings();
    else if ($('backlog').hidden === false) closeBacklog();
    else if (inGame() || !$('title').hidden) openSettings();
    return;
  }
  if (e.key === 'a' || e.key === 'A') { toggleAuto(); return; }
  if (e.key === 'f' || e.key === 'F') { document.documentElement.requestFullscreen?.().catch(() => {}); return; }
  if ([' ', 'Enter', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    if (!inGame() || anyOverlay()) return;
    next();
  }
});

$('hud').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  e.stopPropagation();
  switch (b.dataset.act) {
    case 'config': openSettings(); break;
    case 'bklog': openBacklog(); break;
    case 'qsave': quickSave(); break;
    case 'qload': quickLoad(); break;
    case 'hide': boxEl.hidden = !boxEl.hidden; break;
    case 'hskip': toggleAuto(); break;
    case 'flscr': document.documentElement.requestFullscreen?.().catch(() => {}); break;
  }
});

$('title').addEventListener('click', (e) => {
  const b = e.target.closest('.native'); if (!b) return;
  switch (b.dataset.act) {
    case 'start': start(null); break;
    case 'load': { const s = loadSave(); if (s) start(s); else toast('没有存档'); break; }
    case 'config': openSettings(); break;
  }
});

(async function boot() {
  loadSettings(); wireSettings();
  await loadStory(SET.lang);
  syncSettingsUI();
})();
