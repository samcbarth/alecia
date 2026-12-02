// Alecia core: utils, state, audio, sound, confetti, rewards (XP, streak, coins, challenges, badges), GitHub sync, push.
'use strict';
const REPO = 'samcbarth/alecia-data';
const PROGRESS_PATH = 'data/progress.json';
const VAPID_PUBLIC = 'BOFbJuZ4ostpVhp_-x19R9FyChs2DI_Uv5C4f37qoUlCoQTJ-qNQXwBFO1obim6qsh0x6BUweqQt2NiYwfZv2Sk';
const KEY = 'alecia.v1';

// ---------- utils ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sample = (a, n) => shuffle(a).slice(0, n);
const uniqBy = (a, f) => { const s = new Set(); return a.filter((x) => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
const dayNum = (k) => { const [y, m, d] = k.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
const daysBetween = (a, b) => dayNum(b) - dayNum(a);
const weekKey = (k = dayKey()) => { const [y, m, d] = k.split('-').map(Number); const dt = new Date(y, m - 1, d); const dow = (dt.getDay() + 6) % 7; return addDays(k, -dow); }; // Monday
function seeded(seedStr) { let h = 2166136261; for (const c of seedStr) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }

// FNV-1a 32-bit over UTF-8 (NFC). Must match tools/build_content.js and tools/gen_audio.py.
function fnv(s) { const b = new TextEncoder().encode(s.normalize('NFC')); let h = 0x811c9dc5; for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
// What the audio actually says for a Spanish string
const speechText = (s) => String(s).replace(/[{}]/g, '').replace(/\s\/\s/g, ', ').replace(/\.\.\./g, '').trim();

// ---------- tap-a-word (Duolingo style): every Spanish word in a prompt plays its own audio and shows a hint ----------
const PUNCT = /^[¿¡?!.,;:"'()—…]+|[¿¡?!.,;:"'()—…]+$/g;
let GLOSS = null;
function gloss(w) {
  if (!GLOSS) {
    GLOSS = {};
    const put = (es, en) => { for (const v of String(es).split(' / ')) { const t = v.replace(/[¿¡?!.,;:]/g, '').trim().toLowerCase(); if (!t) continue; const parts = t.split(/\s+/); if (parts.length === 1 && !GLOSS[t]) GLOSS[t] = en; if (parts.length === 2 && /^(el|la|los|las|un|una)$/.test(parts[0]) && !GLOSS[parts[1]]) GLOSS[parts[1]] = en; } };
    for (const u of window.UNITS || []) for (const l of u.lessons) for (const it of l.items) put(it[0], it[1]);
    for (const x of window.SLANG || []) put(x[0], x[1]);
  }
  return GLOSS[w] || '';
}
function tapWords(text, hints = true) {
  return String(text).split(/(\s+)/).map((chunk) => {
    if (!chunk.trim()) return chunk;
    const core = chunk.replace(PUNCT, '').toLowerCase();
    if (!core || core === '/') return esc(chunk);
    return `<span class="w" data-say="${esc(core)}"${hints ? ` data-hint="${esc(gloss(core))}"` : ''}>${esc(chunk)}</span>`;
  }).join('');
}
function hideHint() { document.querySelectorAll('.whint').forEach((h) => h.remove()); }
function showHint(el) {
  hideHint();
  const txt = el.dataset.hint; if (!txt) return;
  const h = document.createElement('div'); h.className = 'whint'; h.textContent = txt;
  document.body.appendChild(h);
  const r = el.getBoundingClientRect(), hw = h.offsetWidth;
  h.style.left = Math.max(8, Math.min(innerWidth - hw - 8, r.left + r.width / 2 - hw / 2)) + 'px';
  h.style.top = Math.max(8, r.top - h.offsetHeight - 8) + 'px';
  setTimeout(hideHint, 2500);
}

// ---------- answer checking (forgiving) ----------
const CONTRACTIONS = { "i'm": 'i am', "you're": 'you are', "it's": 'it is', "he's": 'he is', "she's": 'she is', "we're": 'we are', "they're": 'they are', "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'cannot', "won't": 'will not', "i'll": 'i will', "you'll": 'you will', "let's": 'let us', "that's": 'that is', "what's": 'what is', "how's": 'how is', "i'd": 'i would', "isn't": 'is not', "aren't": 'are not', "where's": 'where is', "there's": 'there is' };
const NOAPOS = Object.fromEntries(Object.entries(CONTRACTIONS).map(([k, v]) => [k.replace("'", ''), v]));
function norm(s, accents = false) {
  let t = String(s).toLowerCase().replace(/[’`]/g, "'").replace(/\(.*?\)/g, ' ');
  t = t.replace(/\b[a-z]+'[a-z]+\b/g, (w) => CONTRACTIONS[w] || w.replace("'", ''));
  t = t.replace(/\b(im|youre|dont|doesnt|didnt|cant|thats|whats|isnt|arent|wont|lets|hes|shes|theyre)\b/g, (w) => NOAPOS[w]);
  if (!accents) t = t.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return t.replace(/[¿¡?!.,;:"—\-–…]/g, ' ').replace(/\s+/g, ' ').trim();
}
// edit distance where swapping two neighboring letters counts as one typo
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[m][n];
}
const alts = (s) => String(s).split(/\s\/\s/).map((x) => x.trim()).concat(String(s).includes(' / ') ? [String(s)] : []);
// returns {ok, exact, best}: ok if equal ignoring accents/punctuation or within a small typo distance
function checkAnswer(user, target) {
  const u = norm(user), ua = norm(user, true);
  let best = null;
  for (const t of alts(target)) {
    const tn = norm(t), ta = norm(t, true);
    if (!tn) continue;
    if (ua === ta) return { ok: true, exact: true, best: t };
    if (u === tn) return { ok: true, exact: false, best: t };
    const d = lev(u, tn), tol = tn.length >= 12 ? 2 : tn.length >= 4 ? 1 : 0;
    if (d <= tol) best = best || { ok: true, exact: false, best: t };
  }
  return best || { ok: false, exact: false, best: alts(target)[0] };
}
const similarity = (a, b) => { const x = norm(a), y = norm(b); if (!x.length && !y.length) return 1; return 1 - lev(x, y) / Math.max(x.length, y.length); };

// ---------- state ----------
const DEFAULT_STATE = () => ({
  v: 1, created: new Date().toISOString(), updated: new Date().toISOString(),
  xp: 0, coins: 50, days: {}, // days: {'YYYY-MM-DD': xp}
  streak: { count: 0, last: null, best: 0, freezes: 1, frozen: [], lost: 0, lostOn: null },
  done: {}, tests: {}, // done[lessonId] = {n, best, last}; tests[unitId] = score
  srs: {}, // srs[es] = {en, say, src, due, ivl, ease, reps}
  ch: { daily: null, weekly: null }, badges: {},
  stats: { lessons: 0, perfect: 0, cards: 0, match: 0, matchBest: null, arcadeBest: 0, blitzBest: 0, listen: 0, speak: 0, chats: {}, stories: {}, slang: 0, games: 0, tests: 0 },
  shop: { theme: 'default', themes: ['default'], boostUntil: 0 },
  settings: { goal: 80, sound: true, rate: 1 },
});
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return deepMerge(DEFAULT_STATE(), s); } catch {}
  return DEFAULT_STATE();
}
function deepMerge(base, o) { for (const k in o) { if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = deepMerge(base[k], o[k]); else base[k] = o[k]; } return base; }
let saveTimer = null;
function save(syncSoon = true) {
  S.updated = new Date().toISOString();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  if (syncSoon && token()) { clearTimeout(saveTimer); saveTimer = setTimeout(() => pushProgress().catch(() => {}), 4000); }
}
const token = () => { try { return localStorage.getItem('alecia.token') || ''; } catch { return ''; } };

// ---------- content index ----------
const UNITS = window.UNITS || [];
const LESSONS = UNITS.flatMap((u, ui) => u.lessons.map((l, li) => ({ ...l, unit: u, ui, li })));
const lessonById = (id) => LESSONS.find((l) => l.id === id);
const unitById = (id) => UNITS.find((u) => u.id === id);
// card = {es, en, say, kind}
const lessonCards = (l) => [...l.items.map((i) => ({ es: i[0], en: i[1], note: i[2] || '', say: i[3] || '', kind: 'word', lesson: l.id })), ...l.sentences.map((s) => ({ es: s[0], en: s[1], say: s[2] || '', kind: 'sent', lesson: l.id }))];
const slangCards = () => (window.SLANG || []).map((s) => ({ es: s[0], en: s[1], ex: s[2], exEn: s[3], level: s[4], kind: 'slang', say: '' }));
const isDone = (id) => !!S.done[id];
function unitDone(u) { return u.lessons.every((l) => isDone(l.id)); }
function lessonUnlocked(l) {
  if (isDone(l.id)) return true;
  if (l.li > 0) return isDone(l.unit.lessons[l.li - 1].id);
  if (l.ui === 0) return true;
  return unitDone(UNITS[l.ui - 1]);
}
const unitUnlocked = (u) => lessonUnlocked(lessonById(u.lessons[0].id));
function learnedCards() {
  const done = LESSONS.filter((l) => isDone(l.id));
  return (done.length ? done : [LESSONS[0]]).flatMap(lessonCards);
}

// ---------- audio ----------
// Every Spanish string has a pre-generated neural-voice MP3 (tools/gen_audio.py). One shared <audio> element is
// reused so Android keeps it unlocked after the first tap. The phone's own robotic voice is only a last resort for
// a string with no MP3, and the sweep test fails if any reachable string lacks one.
let SAYMAP = null;
function sayFor(text) {
  if (!SAYMAP) { SAYMAP = {}; for (const u of window.UNITS || []) for (const l of u.lessons) { for (const it of l.items) if (it[3]) SAYMAP[it[0]] = it[3]; for (const x of l.sentences) if (x[2]) SAYMAP[x[0]] = x[2]; } }
  return SAYMAP[text] || text;
}
const player = new Audio(); player.preload = 'auto';
let pendingSay = null;
window.__missingAudio = [];
function speak(text, opts = {}) {
  const t = speechText(sayFor(String(text)));
  if (!t) return;
  try { speechSynthesis.cancel(); } catch {}
  if (typeof MIC !== 'undefined' && MIC) { stopMic(); document.querySelectorAll('.mic.live').forEach((m) => { m.classList.remove('live'); m.querySelector('span').textContent = 'Tap and speak'; }); }
  const url = 'audio/' + fnv(t) + '.mp3';
  pendingSay = null;
  player.pause();
  player.onerror = () => { if (!player.src.endsWith(url)) return; window.__missingAudio.push(t); };
  player.src = url;
  player.playbackRate = opts.slow ? 0.7 : S.settings.rate || 1;
  player.play().catch((e) => { if (e && e.name === 'NotAllowedError') pendingSay = [text, opts]; });
}
// autoplay before the first tap is blocked on phones: play the queued clip on the first touch instead of going silent
document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('.mic')) { pendingSay = null; return; } if (pendingSay) { const [t, o] = pendingSay; pendingSay = null; speak(t, o); } }, true);
function tts(t, opts = {}) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'es-MX';
  const v = speechSynthesis.getVoices().find((x) => /es[-_](MX|US|VE|419)/i.test(x.lang)) || speechSynthesis.getVoices().find((x) => /^es/i.test(x.lang));
  if (v) u.voice = v;
  u.rate = opts.slow ? 0.7 : 0.95;
  speechSynthesis.speak(u);
}
// download every clip into the offline cache in the background so audio plays instantly with no signal
const AUDIO_CACHE = 'alecia-audio-v1';
const audioDL = { have: 0, total: 0, running: false, done: false };
async function preloadAudio(onProgress) {
  if (audioDL.running || !('caches' in window) || location.protocol === 'file:') return;
  audioDL.running = true;
  try {
    const list = await (await fetch('audio/index.json', { cache: 'no-cache' })).json();
    const c = await caches.open(AUDIO_CACHE);
    const have = new Set((await c.keys()).map((r) => r.url.split('/').pop().replace('.mp3', '')));
    const todo = list.filter((h) => !have.has(h));
    audioDL.total = list.length; audioDL.have = list.length - todo.length; onProgress && onProgress();
    let i = 0;
    const worker = async () => { while (i < todo.length) { const h = todo[i++]; try { const r = await fetch('audio/' + h + '.mp3'); if (r.ok) { await c.put(new URL('audio/' + h + '.mp3', location.href).href, r); audioDL.have++; } } catch {} if (audioDL.have % 50 === 0) onProgress && onProgress(); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    audioDL.done = audioDL.have >= audioDL.total;
  } catch {}
  audioDL.running = false; onProgress && onProgress();
}

// ---------- sound fx ----------
let actx = null;
function beep(notes, type = 'sine', dur = 0.12, vol = 0.12) {
  if (!S.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    for (const f of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur); t += dur * 0.85;
    }
  } catch {}
}
const sfx = {
  good: () => beep([660, 990], 'sine', 0.11),
  bad: () => beep([220, 160], 'square', 0.14, 0.06),
  tap: () => beep([520], 'triangle', 0.04, 0.05),
  win: () => beep([523, 659, 784, 1047], 'triangle', 0.13, 0.1),
  coin: () => beep([988, 1319], 'square', 0.07, 0.05),
};
const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

// ---------- confetti ----------
function confetti(n = 120) {
  const c = document.createElement('canvas'); c.className = 'confetti';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = ['#ff8a00', '#ffd23f', '#1e88e5', '#2ecc71', '#ff4d6d', '#9b5de5'];
  const ps = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4, r: Math.random() * 6, s: 4 + Math.random() * 6, col: pick(cols), vr: (Math.random() - 0.5) * 0.3 }));
  const t0 = performance.now();
  (function fr(t) {
    g.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
    if (t - t0 < 2200) requestAnimationFrame(fr); else c.remove();
  })(t0);
}

// ---------- toast ----------
function toast(html, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html;
  document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}

// ---------- levels ----------
const levelXP = (n) => 50 * n * (n - 1); // XP needed to reach level n (L1 = 0, L2 = 100, L3 = 300, L4 = 600...)
function levelOf(xp) { let n = 1; while (xp >= levelXP(n + 1)) n++; return n; }

// ---------- streak ----------
// On app open: auto-use freezes for missed days, or break the streak.
function checkStreak() {
  const st = S.streak, today = dayKey();
  if (!st.last || st.count === 0) return;
  const gap = daysBetween(st.last, today); // 1 = practiced yesterday
  if (gap <= 1) return;
  const missed = gap - 1;
  if (missed <= st.freezes) {
    for (let i = 1; i <= missed; i++) st.frozen.push(addDays(st.last, i));
    st.freezes -= missed; st.last = addDays(today, -1);
    toast(`${icon('ice')} Streak freeze used for ${missed} day${missed > 1 ? 's' : ''}. Streak saved.`, 4000);
  } else {
    st.lost = st.count; st.lostOn = today; st.count = 0;
  }
  save();
}
function bumpStreak() {
  const st = S.streak, today = dayKey();
  if (st.last === today) return false;
  st.count = st.last && daysBetween(st.last, today) === 1 ? st.count + 1 : 1;
  st.last = today; st.best = Math.max(st.best, st.count);
  return true;
}
const boostOn = () => Date.now() < (S.shop.boostUntil || 0);

// ---------- XP / coins ----------
function addXP(n, quiet = false) {
  if (n <= 0) return 0;
  if (boostOn()) n *= 2;
  const before = levelOf(S.xp), today = dayKey(), wasGoal = (S.days[today] || 0) >= S.settings.goal;
  S.xp += n; S.days[today] = (S.days[today] || 0) + n;
  const newDay = bumpStreak();
  track('xp', n);
  if (newDay && S.streak.count > 1 && !quiet) toast(`${icon('flame')} ${S.streak.count} day streak!`);
  if (!wasGoal && S.days[today] >= S.settings.goal) { toast(`${icon('target')} Daily goal reached!`); addCoins(10, true); }
  const after = levelOf(S.xp);
  if (after > before) { setTimeout(() => { confetti(); sfx.win(); toast(`${icon('star')} Level ${after}! +20 coins`, 3500); }, 400); S.coins += 20; }
  checkBadges(); save(); renderTop();
  return n;
}
function addCoins(n, quiet) { S.coins += n; if (!quiet) sfx.coin(); save(); renderTop(); }

// ---------- SRS (SM-2 lite) ----------
function srsAdd(c, src = 'lesson') {
  if (S.srs[c.es]) return false;
  S.srs[c.es] = { en: c.en, say: c.say || '', src, due: dayKey(), ivl: 0, ease: 2.5, reps: 0 };
  track('learn', 1);
  return true;
}
function srsGrade(es, g) { // g: 0 again, 1 hard, 2 good, 3 easy
  const c = S.srs[es]; if (!c) return;
  if (g === 0) { c.reps = 0; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = dayKey(); }
  else {
    c.reps++;
    c.ivl = c.reps === 1 ? (g === 3 ? 3 : 1) : c.reps === 2 ? (g === 1 ? 3 : 6) : Math.round(c.ivl * (g === 1 ? 1.2 : g === 3 ? c.ease * 1.3 : c.ease));
    c.ease = clamp(c.ease + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0), 1.3, 3);
    c.due = addDays(dayKey(), c.ivl);
  }
  S.stats.cards++; track('card', 1);
}
const srsDue = () => Object.entries(S.srs).filter(([, c]) => c.due <= dayKey()).map(([es, c]) => ({ es, ...c }));

// ---------- challenges ----------
const DAILY_POOL = [
  { id: 'lessons', ev: 'lesson', goals: [2, 3], text: (g) => `Complete ${g} lessons` },
  { id: 'perfect', ev: 'perfect', goals: [1, 2], text: (g) => `Finish ${g} lesson${g > 1 ? 's' : ''} with no mistakes` },
  { id: 'cards', ev: 'card', goals: [15, 25], text: (g) => `Review ${g} flashcards` },
  { id: 'match', ev: 'match', goals: [1, 2], text: (g) => `Play ${g} match game${g > 1 ? 's' : ''}` },
  { id: 'listen', ev: 'listen', goals: [10, 15], text: (g) => `Get ${g} listening answers right` },
  { id: 'speak', ev: 'speak', goals: [5, 8], text: (g) => `Say ${g} phrases correctly out loud` },
  { id: 'arcade', ev: 'arcade', goals: [15, 25], text: (g) => `Score ${g}+ in Falling Words`, max: true },
  { id: 'blitz', ev: 'blitz', goals: [15, 20], text: (g) => `Score ${g}+ in True or False`, max: true },
  { id: 'chatstory', ev: 'chatstory', goals: [1], text: () => `Finish a chat or a story` },
  { id: 'slang', ev: 'slang', goals: [10, 20], text: (g) => `Study ${g} slang words` },
  { id: 'tiles', ev: 'tiles', goals: [5, 8], text: (g) => `Build ${g} sentences correctly` },
];
const WEEKLY_POOL = [
  { id: 'wxp', ev: 'xp', goals: [600], text: (g) => `Earn ${g} XP this week` },
  { id: 'wdays', ev: 'day', goals: [5], text: (g) => `Practice on ${g} different days` },
  { id: 'wlearn', ev: 'learn', goals: [40], text: (g) => `Learn ${g} new words or phrases` },
  { id: 'wgames', ev: 'game', goals: [8], text: (g) => `Play ${g} practice games` },
  { id: 'wtest', ev: 'unittest', goals: [1], text: () => `Pass a unit test` },
];
function ensureChallenges() {
  const today = dayKey(), wk = weekKey();
  if (!S.ch.daily || S.ch.daily.date !== today) {
    const r = seeded('d' + today), goal = S.settings.goal;
    const xpGoal = Math.round(goal * 0.75 / 10) * 10 || 40;
    const pool = DAILY_POOL.slice().sort(() => r() - 0.5).slice(0, 2);
    S.ch.daily = { date: today, list: [{ id: 'xp', ev: 'xp', goal: xpGoal, prog: 0, text: `Earn ${xpGoal} XP` }, ...pool.map((p) => ({ id: p.id, ev: p.ev, max: !!p.max, goal: p.goals[Math.floor(r() * p.goals.length)], prog: 0 }))].map((c) => ({ ...c, claimed: false })) };
  }
  if (!S.ch.weekly || S.ch.weekly.week !== wk) {
    S.ch.weekly = { week: wk, days: [], list: WEEKLY_POOL.map((p) => ({ id: p.id, ev: p.ev, goal: p.goals[0], prog: 0, claimed: false })) };
  }
}
function chText(c, weekly) { if (c.text) return c.text; const p = (weekly ? WEEKLY_POOL : DAILY_POOL).find((x) => x.id === c.id); return p ? p.text(c.goal) : c.id; }
function track(ev, n = 1) {
  ensureChallenges();
  const today = dayKey();
  if (ev === 'xp' && !S.ch.weekly.days.includes(today)) { S.ch.weekly.days.push(today); track('day', 1); }
  for (const [list, weekly] of [[S.ch.daily.list, false], [S.ch.weekly.list, true]]) {
    for (const c of list) {
      if (c.ev !== ev || c.claimed) continue;
      const was = c.prog >= c.goal;
      c.prog = c.max ? Math.max(c.prog, n) : c.prog + n;
      if (!was && c.prog >= c.goal) setTimeout(() => toast(`${icon('chest')} Challenge done: ${esc(chText(c, weekly))}. Claim it in Quests.`, 3500), 600);
    }
  }
  updateQuestDot();
}
function claim(weekly, id) {
  const c = (weekly ? S.ch.weekly : S.ch.daily).list.find((x) => x.id === id);
  if (!c || c.claimed || c.prog < c.goal) return;
  c.claimed = true;
  const coins = weekly ? 60 : 15;
  S.coins += coins;
  if (weekly && S.streak.freezes < 2) S.streak.freezes++;
  confetti(60); sfx.coin();
  toast(`${icon('coin')} +${coins} coins${weekly ? ' and a streak freeze' : ''}`);
  addXP(weekly ? 25 : 10, true);
  save(); updateQuestDot();
}
function updateQuestDot() {
  const b = $('#nav-quests'); if (!b || !S.ch.daily) return;
  const ready = [...S.ch.daily.list, ...S.ch.weekly.list].some((c) => !c.claimed && c.prog >= c.goal);
  b.classList.toggle('dot', ready);
}

// ---------- badges ----------
const BADGES = [
  { id: 'first', name: 'Primer paso', desc: 'Finish your first lesson', ic: 'star', ok: () => S.stats.lessons >= 1 },
  { id: 'streak3', name: 'En racha', desc: '3 day streak', ic: 'flame', ok: () => S.streak.best >= 3 },
  { id: 'streak7', name: 'Una semana', desc: '7 day streak', ic: 'flame', ok: () => S.streak.best >= 7 },
  { id: 'streak30', name: 'Imparable', desc: '30 day streak', ic: 'flame', ok: () => S.streak.best >= 30 },
  { id: 'xp500', name: 'Chévere', desc: 'Earn 500 XP', ic: 'bolt', ok: () => S.xp >= 500 },
  { id: 'xp2000', name: 'Burda de XP', desc: 'Earn 2,000 XP', ic: 'bolt', ok: () => S.xp >= 2000 },
  { id: 'xp5000', name: 'Leyenda', desc: 'Earn 5,000 XP', ic: 'bolt', ok: () => S.xp >= 5000 },
  { id: 'unit1', name: 'Saludos', desc: 'Finish Unit 1', ic: 'trophy', ok: () => unitDone(UNITS[0]) },
  { id: 'unit5', name: 'A mitad', desc: 'Finish Unit 5', ic: 'trophy', ok: () => UNITS[4] && unitDone(UNITS[4]) },
  { id: 'unit10', name: 'Fluido', desc: 'Finish all 10 units', ic: 'crown', ok: () => UNITS.every(unitDone) },
  { id: 'words100', name: 'Cien palabras', desc: 'Learn 100 words or phrases', ic: 'book', ok: () => Object.keys(S.srs).length >= 100 },
  { id: 'words400', name: 'Vocabulario', desc: 'Learn 400 words or phrases', ic: 'book', ok: () => Object.keys(S.srs).length >= 400 },
  { id: 'slang50', name: 'Pana', desc: 'Study 50 slang words', ic: 'chat', ok: () => S.stats.slang >= 50 },
  { id: 'match20', name: 'Rapidito', desc: 'Clear a match game in under 25 seconds', ic: 'bolt', ok: () => S.stats.matchBest && S.stats.matchBest < 25 },
  { id: 'arcade30', name: 'Lluvia de palabras', desc: 'Score 30 in Falling Words', ic: 'target', ok: () => S.stats.arcadeBest >= 30 },
  { id: 'chat1', name: 'Primer chat', desc: 'Finish a chat', ic: 'chat', ok: () => Object.keys(S.stats.chats).length >= 1 },
  { id: 'chatall', name: 'Conversador', desc: 'Finish every chat', ic: 'chat', ok: () => (window.CHATS || []).every((c) => S.stats.chats[c.id]) },
  { id: 'storyall', name: 'Cuentista', desc: 'Finish every story', ic: 'book', ok: () => (window.STORIES || []).every((s) => S.stats.stories[s.id]) },
  { id: 'speak25', name: 'Hablador', desc: 'Say 25 phrases correctly', ic: 'mic', ok: () => S.stats.speak >= 25 },
  { id: 'perfect10', name: 'Perfecto', desc: '10 perfect lessons', ic: 'crown', ok: () => S.stats.perfect >= 10 },
];
function checkBadges() {
  for (const b of BADGES) if (!S.badges[b.id] && b.ok()) { S.badges[b.id] = dayKey(); setTimeout(() => { sfx.win(); toast(`${icon(b.ic)} Badge: <b>${esc(b.name)}</b>`, 3500); }, 900); }
}

// ---------- GitHub sync (FitApp pattern: private data repo via contents API) ----------
const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
const unb64 = (s) => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
const ghHeaders = () => ({ Authorization: `Bearer ${token()}`, Accept: 'application/vnd.github+json' });
const ghApi = (p) => `https://api.github.com/repos/${REPO}/contents/${p}`;
let syncStatus = '';
async function pullProgress() {
  if (!token()) return false;
  try {
    const g = await fetch(ghApi(PROGRESS_PATH) + '?t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
    if (g.status === 404) { syncStatus = 'No progress in the repo yet. It will be created on next save.'; return false; }
    if (!g.ok) { syncStatus = `Sync failed (GitHub ${g.status}). Check the token.`; return false; }
    const remote = JSON.parse(unb64((await g.json()).content));
    if (remote && remote.updated && remote.updated > S.updated) {
      S = deepMerge(DEFAULT_STATE(), remote);
      localStorage.setItem(KEY, JSON.stringify(S));
      syncStatus = 'Loaded newer progress from GitHub.';
      return true;
    }
    syncStatus = 'Up to date.';
  } catch (e) { syncStatus = 'Offline. Progress saved on this phone.'; }
  return false;
}
async function pushProgress() {
  if (!token()) return;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const g = await fetch(ghApi(PROGRESS_PATH) + '?t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
      let sha;
      if (g.ok) {
        const j = await g.json(); sha = j.sha;
        const remote = JSON.parse(unb64(j.content));
        if (remote.updated > S.updated) { S = deepMerge(DEFAULT_STATE(), remote); localStorage.setItem(KEY, JSON.stringify(S)); syncStatus = 'Another device saved newer progress; loaded it.'; renderAll(); return; }
      } else if (g.status !== 404) throw new Error('GitHub ' + g.status);
      const p = await fetch(ghApi(PROGRESS_PATH), { method: 'PUT', headers: ghHeaders(), body: JSON.stringify({ message: `progress ${dayKey()} xp ${S.xp}`, content: b64(JSON.stringify(S, null, 1) + '\n'), sha }) });
      if (p.status === 409 || p.status === 422) continue;
      if (!p.ok) throw new Error('GitHub ' + p.status);
      syncStatus = 'Synced ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return;
    } catch (e) { syncStatus = 'Sync failed (' + e.message + '). Will retry.'; return; }
  }
}

// ---------- web push (reminders sent by the GitHub Actions job in alecia-data) ----------
async function enablePush() {
  if (!token()) return 'Add your GitHub token first. The reminder job reads your subscription from the private repo.';
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'This browser does not support push.';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'Notifications are blocked. Allow them in Chrome site settings.';
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(VAPID_PUBLIC.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  const g = await fetch(ghApi('data/push.json') + '?t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
  const sha = g.ok ? (await g.json()).sha : undefined;
  const body = { subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, saved: new Date().toISOString() };
  const p = await fetch(ghApi('data/push.json'), { method: 'PUT', headers: ghHeaders(), body: JSON.stringify({ message: 'register push subscription', content: b64(JSON.stringify(body, null, 1) + '\n'), sha }) });
  if (!p.ok) return 'Could not save the subscription (GitHub ' + p.status + '). Check the token.';
  try { localStorage.setItem('alecia.push', '1'); } catch {}
  return 'Reminders on. Word of the day at 9am, practice nudge at 7pm.';
}
// If the reminder job marked the subscription dead, re-register quietly
async function checkPushHealth() {
  try {
    if (!token() || localStorage.getItem('alecia.push') !== '1' || Notification.permission !== 'granted') return;
    const g = await fetch(ghApi('data/push.json') + '?t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' });
    if (!g.ok) return;
    const j = JSON.parse(unb64((await g.json()).content));
    if (j.dead) await enablePush();
  } catch {}
}

// ---------- word of the day ----------
let WOTD = [];
async function loadWotd() { try { WOTD = await (await fetch('content/wotd.json')).json(); } catch { WOTD = []; } }
const wotdFor = (k = dayKey()) => (WOTD.length ? WOTD[dayNum(k) % WOTD.length] : null);
