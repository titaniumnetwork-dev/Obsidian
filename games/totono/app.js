const $ = (id) => document.getElementById(id);
const enc = encodeURIComponent;
const SET_KEY = 'totono.settings';
const SAVE_KEY = 'totono';
const QUICK_KEY = 'totono.quick';
const SPEED_MS = { slow: 38, normal: 16, fast: 6, instant: 0 };
const AUTO_MS = { slow: 2400, normal: 1300, fast: 700 };
const SUBS = { ch: 'A Love Story · 浏览器移植版', en: 'A Love Story · browser port', ja: 'A Love Story · ブラウザ移植版' };

function sysLang() {
  const l = (navigator.language || 'en').toLowerCase();
  if (l.startsWith('zh')) return 'ch';
  if (l.startsWith('ja')) return 'ja';
  return 'en';
}
const SET = { lang: sysLang(), textSpeed: 'normal', autoSpeed: 'normal', bgm: 0.32, voice: 1.0 };
const I18N = {
  ch: {
    hud_bklog: '回想', hud_config: '设定', hud_qsave: '快速保存', hud_qload: '快速读取',
    hud_hide: '隐藏文字', hud_hskip: '快进', hud_flscr: '全屏', hud_save: '存档',
    title_op: 'OP', saveTitle: '存档', loadTitle: '读档', slotEmpty: '空槽位',
    title_start: '开始', title_load: '读取', title_config: '设定',
    settings: '设置', lang: '语言', textSpeed: '文字速度', autoSpeed: '自动速度',
    bgm: '音乐', voice: '语音', slow: '慢', normal: '中', fast: '快', instant: '瞬',
    clearSave: '清除存档', toTitle: '标题画面', close: '关闭', backlog: '回想',
    note: '点击 / 空格 前进 · A 自动 · ESC 设置', thanks: '感谢游玩',
    saved: '快速保存完成', noQuick: '没有快速存档', noSave: '没有存档', cleared: '已清除存档',
  },
  en: {
    hud_bklog: 'Backlog', hud_config: 'Config', hud_qsave: 'Quick save', hud_qload: 'Quick load',
    hud_hide: 'Hide', hud_hskip: 'Auto', hud_flscr: 'Full screen', hud_save: 'Save',
    title_op: 'OP', saveTitle: 'Save', loadTitle: 'Load', slotEmpty: 'Empty',
    title_start: 'Start', title_load: 'Continue', title_config: 'Config',
    settings: 'Settings', lang: 'Language', textSpeed: 'Text speed', autoSpeed: 'Auto speed',
    bgm: 'Music', voice: 'Voice', slow: 'Slow', normal: 'Normal', fast: 'Fast', instant: 'Instant',
    clearSave: 'Clear save', toTitle: 'Title screen', close: 'Close', backlog: 'Backlog',
    note: 'Click / Space to advance · A auto · Esc settings', thanks: 'Thanks for playing',
    saved: 'Quick saved', noQuick: 'No quick save', noSave: 'No save', cleared: 'Save cleared',
  },
  ja: {
    hud_bklog: '回想', hud_config: '設定', hud_qsave: 'クイックセーブ', hud_qload: 'クイックロード',
    hud_hide: '文字消し', hud_hskip: 'オート', hud_flscr: 'フルスクリーン', hud_save: 'セーブ',
    title_op: 'OP', saveTitle: 'セーブ', loadTitle: 'ロード', slotEmpty: '空き',
    title_start: '開始', title_load: '読み込み', title_config: '設定',
    settings: '設定', lang: '言語', textSpeed: '文字速度', autoSpeed: 'オート速度',
    bgm: '音楽', voice: '声', slow: '遅い', normal: '普通', fast: '速い', instant: '瞬時',
    clearSave: 'セーブ削除', toTitle: 'タイトル画面', close: '閉じる', backlog: '回想',
    note: 'クリック / スペースで進む · A オート · Esc 設定', thanks: 'プレイありがとう',
    saved: 'クイックセーブ完了', noQuick: 'クイックセーブがありません', noSave: 'セーブがありません', cleared: 'セーブを削除しました',
  },
};
function T(key) { return (I18N[SET.lang] || I18N.ch)[key] || I18N.ch[key] || ''; }
function updateUIText() {
  const t = I18N[SET.lang] || I18N.ch;
  document.documentElement.lang = SET.lang === 'ch' ? 'zh-CN' : SET.lang;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const k = el.dataset.i18n;
    if (t[k]) el.textContent = t[k];
  }
  for (const b of document.querySelectorAll('#hud [data-act]')) b.textContent = t['hud_' + b.dataset.act] || '';
  for (const b of document.querySelectorAll('#title .native')) b.textContent = t['title_' + b.dataset.act] || '';
  const sub = $('subtitle');
  if (sub) sub.textContent = SUBS[SET.lang] || SUBS.ch;
  const logo = $('logo');
  if (logo) logo.src = SET.lang === 'en' ? 'ui/logo_en.webp' : SET.lang === 'ja' ? 'ui/logo_ja.webp' : 'ui/logo.webp';
}

const S = {
  data: null, cache: {}, si: 0, ei: 0, sceneId: '', textIndex: 0,
  bg: '', cg: '', char: '', music: '', auto: false, typing: false,
  timer: null, autoTimer: null, voice: null, bgm: null, text: '', ended: false,
};
let HISTORY = [];

const bgEl = $('bg'), cgEl = $('cg'), charEl = $('char'), nameEl = $('name'), textEl = $('text'), boxEl = $('textbox'), hintEl = $('hint');
const inGame = () => $('title').hidden === true;
const anyOverlay = () => $('settings').hidden === false || $('backlog').hidden === false;

function imgUrl(kind, name) { return `img/${kind}/${enc(name)}.webp`; }

function loadSettings() {
  try { const s = JSON.parse(localStorage.getItem(SET_KEY) || 'null'); if (s && typeof s === 'object') Object.assign(SET, s); } catch (e) {}
}
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ sceneId: S.sceneId, textIndex: S.textIndex })); } catch (e) {} }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function quickSave() { try { localStorage.setItem(QUICK_KEY, JSON.stringify({ sceneId: S.sceneId, textIndex: S.textIndex })); } catch (e) {} toast(T('saved')); }
function quickLoad() {
  try {
    const s = JSON.parse(localStorage.getItem(QUICK_KEY) || 'null');
    if (!s) return toast(T('noQuick'));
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
function setCg(path) {
  if (S.cg === path || !path) return;
  S.cg = path;
  cgEl.classList.remove('on');
  const im = new Image();
  im.onload = () => { cgEl.src = im.src; cgEl.classList.add('on'); };
  im.src = 'img/cg/' + path.replace(/^cg\//, '').replace(/\.png$/, '.webp');
}
function clearCg() { S.cg = ''; cgEl.classList.remove('on'); }

function setChar(name, pos) {
  if (S.char === name) return;
  S.char = name;
  charEl.dataset.pos = pos || 'C';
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

function showChoice(options) {
  const box = $('choices'), list = $('choiceList');
  list.innerHTML = '';
  for (const [text, target] of options) {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = () => { box.hidden = true; jumpTo(target, 1); };
    list.appendChild(b);
  }
  box.hidden = false;
  save();
  clearTimeout(S.autoTimer);
}

function playSe(name) {
  if (!name) return;
  const a = new Audio('se/' + enc(name) + '.ogg');
  a.volume = Math.min(1, SET.voice);
  a.play().catch(() => {});
}

function apply(e) {
  switch (e[0]) {
    case 'se': playSe(e[1]); break;
    case 'bg': if (e[1]) setBg(e[1]); break;
    case 'cg': if (e[1]) setCg(e[1]); break;
    case 'char': if (e[1]) setChar(e[1], e[2]); break;
    case 'clear': clearChar(); break;
    case 'music': setMusic(e[1]); break;
    case 'movie': if (e[1]) playMovie(e[1]); break;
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
  if (S.si + 1 >= S.data.scenes.length) { S.ended = true; $('end').hidden = false; updateTitleBg(); return; }
  $('fade').classList.add('on');
  setTimeout(() => {
    S.si += 1; S.ei = 0; S.textIndex = 0;
    const sc = S.data.scenes[S.si];
    let shown = false;
    while (sc && S.ei < sc.events.length) {
      const e = sc.events[S.ei++];
      if (e[0] === 'text') { S.sceneId = sc.id; S.textIndex += 1; showText(e); shown = true; break; }
      if (e[0] === 'choice') { S.sceneId = sc.id; showChoice(e[1]); shown = true; break; }
      apply(e);
    }
    $('fade').classList.remove('on');
    if (!shown) goNextScene();
  }, 320);
}

function resetStage() {
  S.bg = ''; S.char = ''; S.music = ''; S.cg = '';
  cgEl.classList.remove('on');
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
    else if (e[0] === 'choice') { last = e; break; }
    else apply(e);
  }
  S.sceneId = sc.id; S.textIndex = Math.max(1, count);
  if (last && last[0] === 'choice') { showChoice(last[1]); return; }
  if (last) showText(last, true); else next();
}

function updateTitleBg() {
  const tbg = $('tbg');
  if (!tbg) return;
  let tag = '1';
  if (S.ended) tag = '9';
  else {
    const sv = loadSave();
    if (sv && S.data) {
      const idx = S.data.scenes.findIndex((s) => s.id === sv.sceneId);
      const p = idx < 0 ? 0 : idx / Math.max(1, S.data.scenes.length - 1);
      tag = p > 0.85 ? '9' : p > 0.55 ? '3' : p > 0.25 ? '2' : '1';
    }
  }
  const src = `ui/title_bg_${tag}.webp`;
  if (tbg.getAttribute('src') !== src) tbg.src = src;
  updateParts(tag);
  playTitleBgm();
  if (tbg.getAttribute('src') !== src) tbg.src = src;
}

function setPartImg(img, ch, kind, tag) {
  const order = kind === 'on'
    ? [tag, '3', '9', '1']
    : (tag === '9' ? ['9', '3', '2', '1'] : tag === '3' ? ['3', '2', '1'] : tag === '2' ? ['2', '1'] : ['1', '2']);
  let i = 0;
  img.onerror = () => {
    if (i >= order.length) { img.style.visibility = 'hidden'; return; }
    img.src = `ui/parts/${ch}_${kind}_${order[i++]}.webp`;
  };
  img.style.visibility = '';
  img.src = `ui/parts/${ch}_${kind}_${order[i++]}.webp`;
}
function updateParts(tag) {
  const box = $('parts');
  if (!box) return;
  for (const pc of box.querySelectorAll('.pchar')) {
    const ch = pc.dataset.ch;
    const off = pc.querySelector('.p_off'), on = pc.querySelector('.p_on');
    if (ch === 'neko') {
      const norder = tag === '9' ? ['9', '3', '2', '1'] : [tag, '1', '2'];
      let j = 0;
      off.onerror = () => { if (j < norder.length) off.src = `ui/parts/neko_${norder[j++]}.webp`; };
      off.src = `ui/parts/neko_${norder[j++]}.webp`;
      continue;
    }
    setPartImg(off, ch, 'off', tag);
    if (on) setPartImg(on, ch, 'on', tag);
  }
}
function playTitleBgm() {
  if (!S.titleBgm) {
    const a = new Audio('bgm/bgm27.ogg');
    a.loop = true; a.volume = SET.bgm;
    S.titleBgm = a;
  }
  S.titleBgm.volume = SET.bgm;
  S.titleBgm.play().catch(() => {});
}
function enterGame() {
  if (S.titleBgm) { S.titleBgm.pause(); S.titleBgm = null; }
  $('title').hidden = true; $('end').hidden = true;
  boxEl.hidden = false; $('hud').hidden = false;
}
function start(saveData) {
  S.ended = false;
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

const slotKey = (n) => 'totono.slot.' + n;
function slotData(n) { try { return JSON.parse(localStorage.getItem(slotKey(n)) || 'null'); } catch (e) { return null; } }
function openSlots(mode) {
  S.slotMode = mode;
  $('slotTitle').textContent = mode === 'save' ? T('saveTitle') : T('loadTitle');
  const list = $('slotList'); list.innerHTML = '';
  for (let i = 1; i <= 12; i++) {
    const d = slotData(i);
    const b = document.createElement('button');
    b.className = 'slot';
    const t = document.createElement('b'); t.textContent = String(i);
    const info = document.createElement('small');
    info.textContent = d ? new Date(d.time).toLocaleString() + ' · ' + (d.preview || '') : T('slotEmpty');
    b.append(t, info);
    b.onclick = () => (mode === 'save' ? saveSlot(i) : (d && loadSlot(i)));
    list.appendChild(b);
  }
  $('slots').hidden = false;
  clearTimeout(S.autoTimer);
}
function saveSlot(n) {
  try {
    localStorage.setItem(slotKey(n), JSON.stringify({ sceneId: S.sceneId, textIndex: S.textIndex, time: Date.now(), preview: (S.text || '').slice(0, 22), lang: SET.lang }));
  } catch (e) {}
  openSlots('save');
  toast(T('saved'));
}
function loadSlot(n) {
  const d = slotData(n); if (!d) return;
  $('slots').hidden = true;
  enterGame();
  jumpTo(d.sceneId, d.textIndex);
}
function closeSlots() { $('slots').hidden = true; if (S.auto && !S.typing) scheduleAuto(AUTO_MS[SET.autoSpeed]); }
const MOVIES = { op: 'op.mp4', z01: 'z01.mp4' };
function playMovie(name) {
  const v = $('op');
  if (!v) return;
  const bgm = S.bgm;
  if (bgm) bgm.pause();
  v.hidden = false; v.src = 'video/' + (MOVIES[name] || name); v.currentTime = 0;
  const done = () => {
    v.onended = null; v.onclick = null;
    v.hidden = true; v.pause();
    if (bgm && SET.bgm > 0) bgm.play().catch(() => {});
  };
  v.onended = done; v.onclick = done;
  v.play().catch(done);
}
function playOp() { playMovie('op'); }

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
  const sub = $('subtitle');
  if (sub) sub.textContent = SUBS[SET.lang] || SUBS.ch;
  updateTitleButtons();
}

function updateTitleButtons() {
  const loadBtn = document.querySelector('#title .native[data-act="load"]');
  if (loadBtn) loadBtn.classList.toggle('disabled', !loadSave());
}

async function setLang(lang) {
  if (lang === SET.lang && S.data) return;
  SET.lang = lang; saveSettings(); syncSettingsUI(); updateUIText();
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
  $('toTitle').onclick = () => { closeSettings(); $('title').hidden = false; $('hud').hidden = true; boxEl.hidden = true; updateTitleBg(); };
  $('clearSave').onclick = () => {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(QUICK_KEY); } catch (e) {}
    updateTitleButtons(); toast(T('cleared'));
  };
  $('closeBacklog').onclick = closeBacklog;
  $('closeSlots').onclick = closeSlots;
}

document.body.addEventListener('click', (e) => {
  if (!inGame() || anyOverlay()) return;
  if (e.target.closest('#hud')) return;
  next();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('op').hidden) { $('op').hidden = true; $('op').pause(); return; }
    if (!$('slots').hidden) { closeSlots(); return; }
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
    case 'qload': openSlots('load'); break;
    case 'save': openSlots('save'); break;
    case 'hide': boxEl.hidden = !boxEl.hidden; break;
    case 'hskip': toggleAuto(); break;
    case 'flscr': document.documentElement.requestFullscreen?.().catch(() => {}); break;
  }
});

$('title').addEventListener('click', (e) => {
  const b = e.target.closest('.native'); if (!b) return;
  switch (b.dataset.act) {
    case 'start': start(null); break;
    case 'load': { const s = loadSave(); if (s) start(s); else toast(T('noSave')); break; }
    case 'op': playOp(); break;
    case 'config': openSettings(); break;
  }
});

(async function boot() {
  loadSettings(); wireSettings();
  const qp = new URLSearchParams(location.search).get('lang');
  if (qp && ['ch', 'en', 'ja'].includes(qp)) SET.lang = qp;
  await loadStory(SET.lang);
  syncSettingsUI();
  updateUIText();
  updateTitleBg();
})();
