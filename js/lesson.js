// Exercise types + session player. Lessons, unit tests and several practice games all run through runSession().
'use strict';

// ---------- exercise builders ----------
const spk = (text, cls = '') => `<button class="spk ${cls}" data-say="${esc(text)}" aria-label="Play audio">${icon('speaker')}</button>`;
const spkSlow = (text) => `<button class="spk slow" data-say="${esc(text)}" data-slow="1" aria-label="Play slowly">${icon('turtle')}</button>`;
const sayOf = (c) => c.say || c.es;

function distractors(card, pool, field, n = 3) {
  const t = norm(card[field]);
  const same = pool.filter((c) => c.kind === card.kind && norm(c[field]) !== t);
  const other = pool.filter((c) => norm(c[field]) !== t);
  return uniqBy(shuffle(same).concat(shuffle(other)), (c) => norm(c[field])).slice(0, n).map((c) => c[field]);
}
const mk = {
  intro: (cards) => ({ type: 'intro', cards, graded: false }),
  es2en: (c, pool) => ({ type: 'mc', card: c, prompt: c.es, promptEs: true, answer: c.en, choices: shuffle([c.en, ...distractors(c, pool, 'en')]), q: 'What does this mean?' }),
  en2es: (c, pool) => ({ type: 'mc', card: c, prompt: c.en, promptEs: false, answer: c.es, choices: shuffle([c.es, ...distractors(c, pool, 'es')]), q: 'How do you say this in Spanish?' }),
  listenPick: (c, pool) => ({ type: 'listen', card: c, answer: c.es, choices: shuffle([c.es, ...distractors(c, pool, 'es')]), q: 'What do you hear?' }),
  listenType: (c) => ({ type: 'type', card: c, listen: true, answer: c.es, q: 'Type what you hear' }),
  typeEs: (c) => ({ type: 'type', card: c, listen: false, answer: c.es, q: 'Write this in Spanish' }),
  tilesEs: (c, pool) => ({ type: 'tiles', card: c, prompt: c.en, answer: c.es, lang: 'es', extra: extraTiles(c.es, pool.map((x) => x.es)), q: 'Translate this sentence' }),
  tilesEn: (c, pool) => ({ type: 'tiles', card: c, prompt: c.es, promptEs: true, answer: c.en, lang: 'en', extra: extraTiles(c.en, pool.map((x) => x.en)), q: 'Translate this sentence' }),
  cloze: (z) => { const ans = z[0].match(/\{(.+?)\}/)[1]; return { type: 'cloze', card: { es: z[0].replace(/[{}]/g, ''), en: z[1] }, text: z[0], answer: ans, choices: shuffle([ans, ...z[2]]), q: 'Fill in the blank' }; },
  speak: (c) => ({ type: 'speak', card: c, answer: c.es, q: 'Say this out loud' }),
  match: (cards) => ({ type: 'match', cards: cards.slice(0, 5), q: 'Tap the matching pairs' }),
};
const tokenize = (s) => s.replace(/[¿¡?!.,;:"—…]/g, ' ').split(/\s+/).filter(Boolean);
function extraTiles(answer, pool) {
  const have = new Set(tokenize(answer).map((w) => w.toLowerCase()));
  const words = uniqBy(shuffle(pool.flatMap(tokenize)).filter((w) => !have.has(w.toLowerCase())), (w) => w.toLowerCase());
  return words.slice(0, Math.min(4, Math.max(2, Math.ceil(tokenize(answer).length / 2))));
}

function buildLesson(l, firstTime) {
  const cards = lessonCards(l), words = cards.filter((c) => c.kind === 'word'), sents = cards.filter((c) => c.kind === 'sent');
  const pool = l.unit.lessons.flatMap(lessonCards);
  const w = shuffle(words), s = shuffle(sents);
  const exs = [
    ...w.slice(0, 4).map((c) => mk.es2en(c, pool)),
    ...w.slice(4, 6).map((c) => mk.en2es(c, pool)),
    ...w.slice(6, 8).map((c) => mk.listenPick(c, pool)),
    mk.listenType(w[8]), mk.typeEs(w[9] || w[0]),
    ...s.slice(0, 3).map((c) => mk.tilesEs(c, pool)),
    mk.tilesEn(s[3], pool),
    ...sample(l.cloze, 2).map(mk.cloze),
    mk.speak(s[4]),
  ];
  const mixed = shuffle(exs);
  mixed.splice(Math.floor(mixed.length / 2), 0, mk.match(shuffle(words)));
  return firstTime ? [mk.intro(words), ...mixed] : mixed;
}
function buildTest(u) {
  const ls = u.lessons, pool = ls.flatMap(lessonCards);
  const words = shuffle(pool.filter((c) => c.kind === 'word')), sents = shuffle(pool.filter((c) => c.kind === 'sent'));
  const exs = [
    ...words.slice(0, 4).map((c) => mk.es2en(c, pool)), ...words.slice(4, 7).map((c) => mk.en2es(c, pool)),
    ...words.slice(7, 10).map((c) => mk.listenPick(c, pool)), mk.listenType(words[10]), mk.typeEs(words[11]), mk.typeEs(words[12]),
    ...sents.slice(0, 4).map((c) => mk.tilesEs(c, pool)), mk.tilesEn(sents[4], pool),
    ...sample(ls.flatMap((l) => l.cloze), 3).map(mk.cloze),
  ];
  return shuffle(exs);
}

// ---------- exercise renderers ----------
// Each returns { html, mount(root, api), check() -> {ok, exact, shown}, solve() }. api.ready(bool), api.finish(ok) for self-grading types.
const ACCENTS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'];
const R = {
  intro(ex) {
    return {
      html: `<h2 class="q">New words</h2><p class="mute">Tap to hear each one, then continue.</p><div class="introlist">${ex.cards.map((c) => `<button class="introw" data-say="${esc(sayOf(c))}">${icon('speaker')}<span class="es">${esc(c.es)}</span><span class="en">${esc(c.en)}</span></button>`).join('')}</div>`,
      mount(root, api) { api.ready(true); api.label('Continue'); },
      check: () => ({ ok: true, exact: true, skipFeedback: true }), solve() {},
    };
  },
  mc(ex) {
    let sel = null;
    return {
      html: `<h2 class="q">${ex.q}</h2><div class="prompt">${ex.promptEs ? spk(sayOf(ex.card)) : ''}<span class="${ex.promptEs ? 'es' : 'en'}">${ex.promptEs ? tapWords(ex.prompt, false) : esc(ex.prompt)}</span></div>
        <div class="choices">${ex.choices.map((c, i) => `<button class="choice" data-i="${i}"><span class="num">${i + 1}</span>${esc(c)}</button>`).join('')}</div>`,
      mount(root, api) {
        if (ex.promptEs) speak(sayOf(ex.card));
        $$('.choice', root).forEach((b) => b.onclick = () => { sfx.tap(); $$('.choice', root).forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = ex.choices[+b.dataset.i]; if (!ex.promptEs) speak(sel === ex.answer ? sayOf(ex.card) : sel); api.ready(true); });
      },
      check: () => ({ ok: sel === ex.answer, exact: true, shown: ex.answer }),
      solve(root) { $$('.choice', root)[ex.choices.indexOf(ex.answer)].click(); },
    };
  },
  listen(ex) {
    let sel = null;
    return {
      html: `<h2 class="q">${ex.q}</h2><div class="bigspk">${spk(sayOf(ex.card), 'big')}${spkSlow(sayOf(ex.card))}</div>
        <div class="choices">${ex.choices.map((c, i) => `<button class="choice" data-i="${i}"><span class="num">${i + 1}</span>${esc(c)}</button>`).join('')}</div>`,
      mount(root, api) { setTimeout(() => speak(sayOf(ex.card)), 250); $$('.choice', root).forEach((b) => b.onclick = () => { sfx.tap(); $$('.choice', root).forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = ex.choices[+b.dataset.i]; api.ready(true); }); },
      check: () => ({ ok: sel === ex.answer, exact: true, shown: ex.answer, ev: 'listen' }),
      solve(root) { $$('.choice', root)[ex.choices.indexOf(ex.answer)].click(); },
    };
  },
  type(ex) {
    return {
      html: `<h2 class="q">${ex.q}</h2>${ex.listen ? `<div class="bigspk">${spk(sayOf(ex.card), 'big')}${spkSlow(sayOf(ex.card))}</div>` : `<div class="prompt"><span class="en">${esc(ex.card.en)}</span></div>`}
        <textarea class="typein" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe en español"></textarea>
        <div class="accents">${ACCENTS.map((a) => `<button class="acc" data-a="${a}">${a}</button>`).join('')}</div>`,
      mount(root, api) {
        const t = $('.typein', root);
        if (ex.listen) setTimeout(() => speak(sayOf(ex.card)), 250);
        t.oninput = () => api.ready(t.value.trim().length > 0);
        t.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); if (t.value.trim()) api.submit(); } };
        $$('.acc', root).forEach((b) => b.onmousedown = (e) => { e.preventDefault(); const s = t.selectionStart, en = t.selectionEnd; t.value = t.value.slice(0, s) + b.dataset.a + t.value.slice(en); t.selectionStart = t.selectionEnd = s + 1; t.dispatchEvent(new Event('input')); });
        if (!matchMedia('(pointer: coarse)').matches) t.focus();
      },
      check(root) { const v = $('.typein', root).value; const r = checkAnswer(v, ex.answer); return { ok: r.ok, exact: r.exact, shown: r.best, ev: ex.listen ? 'listen' : null }; },
      solve(root) { const t = $('.typein', root); t.value = alts(ex.answer)[0]; t.dispatchEvent(new Event('input')); },
    };
  },
  tiles(ex) {
    const target = tokenize(ex.answer);
    const tiles = shuffle([...target, ...ex.extra].map((w, i) => ({ w, i })));
    let chosen = [];
    return {
      html: `<h2 class="q">${ex.q}</h2><div class="prompt">${ex.promptEs ? spk(sayOf(ex.card)) : ''}<span class="${ex.promptEs ? 'es' : 'en'}">${ex.promptEs ? tapWords(ex.prompt) : esc(ex.prompt)}</span></div>
        <div class="tilebox answer"></div><div class="tilebox bank">${tiles.map((t) => `<button class="tile" data-i="${t.i}">${esc(t.w)}</button>`).join('')}</div>`,
      mount(root, api) {
        if (ex.promptEs) speak(sayOf(ex.card));
        const ans = $('.answer', root), bank = $('.bank', root);
        const sync = () => { api.ready(chosen.length > 0); };
        bank.onclick = (e) => {
          const b = e.target.closest('.tile'); if (!b || b.classList.contains('used')) return;
          sfx.tap(); b.classList.add('used'); chosen.push(+b.dataset.i);
          const c = document.createElement('button'); c.className = 'tile'; c.textContent = b.textContent; c.dataset.i = b.dataset.i; ans.appendChild(c);
          if (ex.lang === 'es') speak(b.textContent.toLowerCase());
          sync();
        };
        ans.onclick = (e) => {
          const b = e.target.closest('.tile'); if (!b) return;
          sfx.tap(); chosen = chosen.filter((x) => x !== +b.dataset.i); b.remove();
          $(`.bank .tile[data-i="${b.dataset.i}"]`, root).classList.remove('used'); sync();
        };
      },
      check(root) {
        const words = $$('.answer .tile', root).map((b) => b.textContent);
        const ok = words.join(' ').toLowerCase() === target.join(' ').toLowerCase();
        return { ok, exact: true, shown: ex.answer, ev: ok ? 'tiles' : null };
      },
      solve(root) { const used = new Set(); for (const w of target) { const b = $$('.bank .tile', root).find((x) => !x.classList.contains('used') && x.textContent === w && !used.has(x)); used.add(b); b.click(); } },
    };
  },
  cloze(ex) {
    let sel = null;
    const parts = ex.text.split(/\{.+?\}/);
    return {
      html: `<h2 class="q">${ex.q}</h2><div class="prompt cloze"><span class="es">${tapWords(parts[0])}<span class="blank">____</span>${tapWords(parts[1] || '')}</span></div><p class="en mute">${esc(ex.card.en)}</p>
        <div class="choices row2">${ex.choices.map((c, i) => `<button class="choice" data-i="${i}">${esc(c)}</button>`).join('')}</div>`,
      mount(root, api) { $$('.choice', root).forEach((b) => b.onclick = () => { sfx.tap(); $$('.choice', root).forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = ex.choices[+b.dataset.i]; $('.blank', root).textContent = sel; $('.blank', root).classList.add('filled'); api.ready(true); }); },
      check: () => ({ ok: sel === ex.answer, exact: true, shown: ex.card.es }),
      solve(root) { $$('.choice', root)[ex.choices.indexOf(ex.answer)].click(); },
    };
  },
  speak(ex) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    return {
      html: `<h2 class="q">${ex.q}</h2><div class="prompt">${spk(sayOf(ex.card))}<span class="es">${tapWords(ex.card.es)}</span></div><p class="en mute">${esc(ex.card.en)}</p>
        <button class="mic ${SR ? '' : 'off'}">${icon('mic')}<span>${SR ? 'Tap and speak' : 'Speech not supported here'}</span></button><p class="heard mute"></p>
        <button class="linkbtn skip">Can't speak now</button>`,
      mount(root, api) {
        speak(sayOf(ex.card));
        const mic = $('.mic', root), heard = $('.heard', root);
        const idle = () => { mic.classList.remove('live'); $('span', mic).textContent = 'Tap and speak'; };
        $('.skip', root).onclick = () => { stopMic(); api.finish(true, { skipped: true }); };
        if (!SR) return;
        mic.onclick = () => {
          if (MIC) { stopMic(); idle(); return; } // tapping while listening cancels, tap again to start over
          try { player.pause(); } catch {}
          let r;
          try { r = new SR(); } catch { heard.textContent = 'Microphone not available here.'; return; }
          const me = { r, done: false }; MIC = me;
          const live = () => MIC === me && root.isConnected; // ignore events from an old or abandoned attempt
          r.lang = 'es-MX'; r.maxAlternatives = 5; r.interimResults = false; r.continuous = false;
          r.onresult = (e) => {
            if (!live()) return;
            const opts = [...(e.results[0] || [])].map((a) => a.transcript).filter(Boolean);
            if (!opts.length) { heard.textContent = 'Did not catch that. Tap the mic and try again.'; return; }
            const best = opts.map((t) => ({ t, s: similarity(t, ex.card.es) })).sort((a, b) => b.s - a.s)[0];
            heard.textContent = `Heard: "${best.t}" (${Math.round(best.s * 100)}%)`;
            if (best.s >= 0.7) { me.done = true; stopMic(); idle(); track('speak', 1); S.stats.speak++; api.finish(true, { heard: best.t }); }
            else { sfx.bad(); vibrate(80); heard.textContent += '. Tap the mic and try again.'; }
          };
          r.onerror = (e) => {
            if (!live() || e.error === 'aborted') return;
            heard.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Microphone blocked. Allow it in Chrome settings.' : e.error === 'no-speech' ? 'Did not hear anything. Tap the mic and try again.' : 'Did not catch that. Tap the mic and try again.';
          };
          r.onend = () => { if (MIC === me) MIC = null; if (root.isConnected) idle(); };
          mic.classList.add('live'); $('span', mic).textContent = 'Listening... tap to cancel'; heard.textContent = '';
          try { r.start(); } catch { MIC = null; idle(); heard.textContent = 'Mic busy. Tap again in a second.'; }
        };
      },
      check: () => ({ ok: true, exact: true }), solve(root) { $('.skip', root).click(); },
      selfGraded: true,
    };
  },
  match(ex) {
    const left = shuffle(ex.cards), right = shuffle(ex.cards);
    let pickL = null, pickR = null, matched = 0, misses = 0;
    return {
      html: `<h2 class="q">${ex.q}</h2><div class="matchgrid"><div>${left.map((c) => `<button class="mt" data-k="${esc(c.es)}" data-side="l">${esc(c.es)}</button>`).join('')}</div><div>${right.map((c) => `<button class="mt" data-k="${esc(c.es)}" data-side="r">${esc(c.en)}</button>`).join('')}</div></div>`,
      mount(root, api) {
        $$('.mt', root).forEach((b) => b.onclick = () => {
          if (b.classList.contains('ok')) return;
          const side = b.dataset.side;
          $$(`.mt[data-side="${side}"]`, root).forEach((x) => x.classList.remove('sel'));
          b.classList.add('sel');
          if (side === 'l') { pickL = b; speak(b.dataset.k); } else pickR = b;
          if (pickL && pickR) {
            if (pickL.dataset.k === pickR.dataset.k) { sfx.good(); [pickL, pickR].forEach((x) => { x.classList.remove('sel'); x.classList.add('ok'); }); matched++; if (matched === ex.cards.length) setTimeout(() => api.finish(true, { misses }), 350); }
            else { sfx.bad(); misses++; const a = pickL, c = pickR; [a, c].forEach((x) => x.classList.add('bad')); setTimeout(() => [a, c].forEach((x) => x.classList.remove('bad', 'sel')), 450); }
            pickL = pickR = null;
          }
        });
      },
      check: () => ({ ok: true, exact: true }),
      solve(root) { for (const c of ex.cards) { $(`.mt[data-side="l"][data-k="${CSS.escape(c.es)}"]`, root).click(); $(`.mt[data-side="r"][data-k="${CSS.escape(c.es)}"]`, root).click(); } },
      selfGraded: true,
    };
  },
};

// one speech recognizer at a time, stopped whenever the screen changes
let MIC = null;
function stopMic() { const m = MIC; MIC = null; if (m) { try { m.r.onresult = m.r.onerror = null; m.r.abort(); } catch {} } }

// ---------- session player ----------
// opts: {title, exs, mode: 'lesson'|'test'|'game', requeue, onDone(result)}
let SESSION = null;
function runSession(opts) {
  stopMic();
  const ov = $('#overlay');
  const queue = opts.exs.filter(Boolean).slice();
  const gradedTotal = queue.filter((e) => e.graded !== false).length;
  const st = { i: 0, firstOk: 0, firstSeen: new Set(), mistakes: 0, combo: 0, maxCombo: 0, t0: Date.now(), done: 0 };
  SESSION = { opts, st };
  ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess"><div class="sesstop"><button class="x" aria-label="Quit">${icon('x')}</button><div class="bar"><i></i></div><span class="combo"></span></div><div class="exwrap"></div>
    <div class="foot"><div class="fb"></div><button class="btn primary check" disabled>Check</button></div></div>`;
  $('.x', ov).onclick = () => { if (confirm('Quit? Progress in this session will be lost.')) closeOverlay(); };
  next();

  function setBar() { $('.bar i', ov).style.width = Math.min(100, (st.done / Math.max(1, gradedTotal)) * 100) + '%'; }
  function next() {
    stopMic();
    setBar();
    if (st.i >= queue.length) return finish();
    const ex = queue[st.i];
    const r = R[ex.type](ex);
    const wrap = $('.exwrap', ov), foot = $('.foot', ov), btn = $('.check', ov), fb = $('.fb', ov);
    wrap.innerHTML = `<div class="ex ex-${ex.type}">${r.html}</div>`;
    foot.className = 'foot'; fb.innerHTML = ''; btn.textContent = 'Check'; btn.disabled = true; btn.style.display = r.selfGraded ? 'none' : '';
    let answered = false;
    const api = {
      ready: (b) => { if (!answered) btn.disabled = !b; },
      label: (t) => { btn.textContent = t; },
      submit: () => btn.click(),
      finish: (ok, info = {}) => { if (answered) return; answered = true; grade({ ok, exact: true, info, selfGraded: true }); },
    };
    window.__ex = { ex, solve: () => r.solve(wrap), check: () => btn.click() };
    r.mount(wrap, api);
    btn.onclick = () => {
      if (answered) { st.i++; next(); return; }
      answered = true;
      const res = r.check(wrap);
      if (res.skipFeedback) { st.i++; next(); return; }
      grade(res);
    };
    function grade(res) {
      const graded = ex.graded !== false;
      const first = !st.firstSeen.has(ex); st.firstSeen.add(ex);
      if (res.ok) {
        if (graded) { if (first) st.firstOk++; st.done++; }
        st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo);
        if (res.ev) track(res.ev, 1);
        if (res.ev === 'listen') S.stats.listen++;
        if (opts.mode === 'game') addXP(2, true);
        sfx.good(); vibrate(15);
      } else {
        st.mistakes++; st.combo = 0; sfx.bad(); vibrate([40, 40, 40]);
        if (opts.requeue !== false) queue.push(ex); else st.done++;
      }
      const cmb = $('.combo', ov); cmb.textContent = st.combo >= 3 ? `${st.combo} in a row` : ''; cmb.classList.toggle('hot', st.combo >= 5);
      setBar();
      if (res.selfGraded && !res.info?.misses && !res.info?.skipped && ex.type !== 'speak') { st.i++; return next(); }
      const praise = pick(['¡Chévere!', '¡Muy bien!', '¡Excelente!', '¡Eso es!', '¡Fino!', '¡Perfecto!']);
      const shown = res.shown ? `<div class="ans"><span>${esc(res.shown)}</span>${ex.card ? spk(sayOf(ex.card)) : ''}</div>` : '';
      const fix = res.ok && !res.exact && res.shown ? `<div class="fix">Small fix: <b>${esc(res.shown)}</b></div>` : '';
      foot.className = 'foot ' + (res.ok ? 'good' : 'bad');
      fb.innerHTML = res.ok
        ? `<div class="fbh">${icon('check')} ${res.info?.skipped ? 'Skipped' : praise}</div>${fix}${res.info?.heard ? `<div class="fix">Heard: ${esc(res.info.heard)}</div>` : ''}${ex.type === 'cloze' || ex.type === 'tiles' ? shown : ''}`
        : `<div class="fbh">${icon('x')} Correct answer:</div>${shown}`;
      btn.style.display = ''; btn.disabled = false; btn.textContent = 'Continue';
      if (ex.card && (ex.type === 'cloze' || ex.type === 'tiles' || !res.ok)) speak(sayOf(ex.card));
      if (res.selfGraded) { btn.onclick = () => { st.i++; next(); }; }
    }
  }
  function finish() {
    stopMic();
    const secs = Math.round((Date.now() - st.t0) / 1000);
    const acc = gradedTotal ? Math.round((st.firstOk / gradedTotal) * 100) : 100;
    const result = { acc, mistakes: st.mistakes, maxCombo: st.maxCombo, secs, perfect: st.mistakes === 0 };
    const extra = opts.onDone ? opts.onDone(result) || {} : {};
    const pass = extra.pass !== false;
    if (pass) { confetti(); sfx.win(); } else sfx.bad();
    ov.innerHTML = `<div class="sess done"><div class="donebox">${turpial(140, pass ? 'happy' : 'sad')}
      <h1>${esc(extra.title || (pass ? '¡Lección completa!' : 'Casi...'))}</h1>${extra.sub ? `<p class="mute">${esc(extra.sub)}</p>` : ''}
      <div class="stats3"><div class="st xp"><b>${extra.xp || 0}</b><span>XP</span></div><div class="st acc"><b>${acc}%</b><span>Accuracy</span></div><div class="st time"><b>${Math.floor(secs / 60)}:${pad(secs % 60)}</b><span>Time</span></div></div>
      ${extra.coins ? `<p class="coinline">${icon('coin')} +${extra.coins} coins</p>` : ''}
      <button class="btn primary big cont">Continue</button>${extra.retry ? '<button class="btn ghost retry">Try again</button>' : ''}</div></div>`;
    $('.cont', ov).onclick = () => { closeOverlay(); };
    if (extra.retry) $('.retry', ov).onclick = extra.retry;
    window.__ex = { done: true, result };
  }
}
function closeOverlay() { stopMic(); const ov = $('#overlay'); ov.className = 'overlay'; ov.innerHTML = ''; SESSION = null; window.__ex = null; window.__game = null; try { speechSynthesis.cancel(); } catch {} renderAll(); }

// ---------- lesson / test entry points ----------
function startLesson(id) {
  const l = lessonById(id); if (!l) return;
  const first = !isDone(id);
  const go = () => runSession({
    title: l.title, mode: 'lesson', exs: buildLesson(l, first),
    onDone(r) {
      let xp = 15 + (r.perfect ? 5 : 0) + Math.floor(r.maxCombo / 5) * 2;
      const coins = 10 + (r.perfect ? 5 : 0);
      const d = S.done[id] || { n: 0, best: 0 };
      S.done[id] = { n: d.n + 1, best: Math.max(d.best, r.acc), last: dayKey() };
      S.stats.lessons++; if (r.perfect) { S.stats.perfect++; track('perfect', 1); }
      track('lesson', 1);
      let added = 0; for (const c of lessonCards(l)) if (srsAdd(c)) added++;
      S.coins += coins;
      xp = addXP(xp);
      return { xp, coins, sub: added ? `${added} new words and phrases added to your flashcards` : `${l.unit.title}: ${l.title}` };
    },
  });
  if (first && l.tip) showTip(l, go); else go();
}
function showTip(l, go) {
  const ov = $('#overlay'); ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess tipview"><div class="sesstop"><button class="x">${icon('x')}</button></div><div class="donebox">${turpial(120, 'talk')}
    <div class="bubble"><b>${esc(l.title)}</b><p>${esc(l.tip)}</p></div><button class="btn primary big">Start lesson</button></div></div>`;
  $('.x', ov).onclick = closeOverlay;
  $('.btn', ov).onclick = go;
}
function startTest(uid, testOut = false) {
  const u = unitById(uid);
  runSession({
    title: u.title + ' test', mode: 'test', requeue: false, exs: buildTest(u),
    onDone(r) {
      const pass = r.acc >= 80;
      S.stats.tests++;
      if (!pass) { save(); return { pass: false, title: 'Casi...', sub: `You need 80% to pass. You got ${r.acc}%.`, xp: 0, retry: () => startTest(uid, testOut) }; }
      S.tests[uid] = Math.max(S.tests[uid] || 0, r.acc);
      track('unittest', 1);
      if (testOut) for (const uu of UNITS.slice(0, UNITS.indexOf(u) + 1)) for (const l of uu.lessons) if (!S.done[l.id]) { S.done[l.id] = { n: 0, best: r.acc, last: dayKey(), testedOut: true }; lessonCards(l).forEach((c) => srsAdd(c)); }
      S.coins += 30;
      const xp = addXP(testOut ? 40 : 30);
      return { xp, coins: 30, title: testOut ? '¡Saltaste!' : '¡Prueba aprobada!', sub: testOut ? `Unit ${UNITS.indexOf(u) + 1} and everything before it is unlocked.` : `You earned the crown for ${u.title}.` };
    },
  });
}
