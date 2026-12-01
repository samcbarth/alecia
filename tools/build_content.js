// Validates content, writes tools/audio_jobs.json (every Spanish string the app can speak + its voice) and content/wotd.json.
// Run: node tools/build_content.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ['units1.js', 'units2.js', 'slang.js', 'chats.js', 'stories.js']) vm.runInContext(fs.readFileSync(path.join(root, 'content', f), 'utf8'), ctx);
const { UNITS, SLANG, CHATS, STORIES } = ctx.window;

// must match js/core.js
const fnv = (s) => { const b = Buffer.from(s.normalize('NFC'), 'utf8'); let h = 0x811c9dc5; for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const speechText = (s) => String(s).replace(/[{}]/g, '').replace(/\s\/\s/g, ', ').replace(/\.\.\./g, '').trim();
const tokenize = (s) => s.replace(/[¿¡?!.,;:"—…]/g, ' ').split(/\s+/).filter(Boolean);
// must match tapWords() in js/core.js
const PUNCT = /^[¿¡?!.,;:"'()—…]+|[¿¡?!.,;:"'()—…]+$/g;
const words = (s) => String(s).replace(/[{}]/g, '').split(/\s+/).map((w) => w.replace(PUNCT, '').toLowerCase()).filter((w) => w && w !== '/');

const V = { mxF: 'es-MX-DaliaNeural', mxM: 'es-MX-JorgeNeural', veF: 'es-VE-PaolaNeural', veM: 'es-VE-SebastianNeural' };
const jobs = new Map();
const add = (text, voice) => { const t = speechText(text); if (!t) return; const h = fnv(t); if (!jobs.has(h)) jobs.set(h, { hash: h, text: t, voice }); };
const errors = [];
const ids = new Set();

for (const u of UNITS) {
  for (const l of u.lessons) {
    if (ids.has(l.id)) errors.push('duplicate lesson id ' + l.id); ids.add(l.id);
    if (l.items.length !== 10) errors.push(`${l.id}: ${l.items.length} items`);
    if (l.sentences.length !== 5) errors.push(`${l.id}: ${l.sentences.length} sentences`);
    if (l.cloze.length < 2) errors.push(`${l.id}: ${l.cloze.length} cloze`);
    const ens = new Set();
    l.items.forEach((it, i) => { add(it[3] || it[0], i % 2 ? V.mxM : V.mxF); words(it[0]).forEach((w) => add(w, V.mxF)); const k = it[1].toLowerCase(); if (ens.has(k)) errors.push(`${l.id}: duplicate meaning "${it[1]}"`); ens.add(k); });
    l.sentences.forEach((s, i) => { add(s[2] || s[0], i % 2 ? V.mxF : V.mxM); words(s[0]).forEach((w) => add(w, V.mxF)); });
    for (const z of l.cloze) {
      const m = z[0].match(/\{(.+?)\}/);
      if (!m) { errors.push(`${l.id}: cloze without {answer}: ${z[0]}`); continue; }
      if (z[2].some((w) => w === m[1])) errors.push(`${l.id}: cloze distractor equals answer: ${z[0]}`);
      if (new Set(z[2]).size !== z[2].length) errors.push(`${l.id}: duplicate cloze distractors: ${z[0]}`);
      add(z[0], V.mxM); words(z[0]).forEach((w) => add(w, V.mxF));
    }
  }
}
SLANG.forEach((s, i) => {
  if (s.length !== 5) errors.push('slang entry malformed: ' + s[0]);
  if (!['ok', 'casual', 'careful'].includes(s[4])) errors.push('slang level bad: ' + s[0]);
  add(s[0], V.veF); add(s[2], i % 2 ? V.veM : V.veF); words(s[0]).forEach((w) => add(w, V.veF)); words(s[2]).forEach((w) => add(w, V.veF));
});
for (const c of CHATS) for (const st of c.steps) {
  if (st.them) { add(st.them[0], V.veF); words(st.them[0]).forEach((w) => add(w, V.veF)); }
  if (st.you) { if (st.you.filter((o) => o.ok).length !== 1) errors.push(`${c.id}: step needs exactly one ok option`); st.you.forEach((o) => { add(o.es, V.veM); words(o.es).forEach((w) => add(w, V.veM)); }); }
}
for (const s of STORIES) { s.lines.forEach((l) => { add(l[0], l[2] === 'm' ? V.veM : V.veF); words(l[0]).forEach((w) => add(w, V.veF)); }); s.qs.forEach((q) => add(q[0], V.veF)); }

// word of the day: slang (not vulgar) + unit words, shuffled with a fixed seed so the order is stable
const wotd = [];
for (const s of SLANG) if (s[4] !== 'careful') wotd.push({ es: s[0], en: s[1], ex: s[2], exEn: s[3], kind: 'slang' });
for (const u of UNITS) for (const l of u.lessons) for (const it of l.items) {
  if (it[3]) continue;
  const head = it[0].split(' / ')[0].replace(/^(el|la|los|las|un|una) /, '').replace(/[¿?¡!]/g, '').toLowerCase();
  const ex = l.sentences.find((s) => s[0].toLowerCase().includes(head));
  wotd.push({ es: it[0], en: it[1], ex: ex ? ex[0] : '', exEn: ex ? ex[1] : '', kind: 'word' });
}
let seed = 20261129; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = wotd.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [wotd[i], wotd[j]] = [wotd[j], wotd[i]]; }
fs.writeFileSync(path.join(root, 'content', 'wotd.json'), JSON.stringify(wotd));
fs.writeFileSync(path.join(__dirname, 'audio_jobs.json'), JSON.stringify([...jobs.values()], null, 0));
fs.writeFileSync(path.join(root, 'audio', 'index.json'), JSON.stringify([...jobs.keys()].sort()));

const lessons = UNITS.reduce((a, u) => a + u.lessons.length, 0);
const items = UNITS.reduce((a, u) => a + u.lessons.reduce((b, l) => b + l.items.length + l.sentences.length, 0), 0);
console.log(`units ${UNITS.length}, lessons ${lessons}, words+phrases ${items}, slang ${SLANG.length}, chats ${CHATS.length}, stories ${STORIES.length}`);
console.log(`audio jobs ${jobs.size}, wotd ${wotd.length}`);
if (errors.length) { console.log('ERRORS:\n' + errors.join('\n')); process.exit(1); }
console.log('content OK');
