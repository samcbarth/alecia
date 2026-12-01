// Practice games: flashcards, match, falling words, true/false blitz, plus session games (listening, builder, fill blank, speak), chats, stories.
'use strict';

// ---------- decks ----------
function deckList() {
  return [{ id: 'learned', name: 'My words' }, { id: 'slang', name: 'Venezuelan slang' }, ...UNITS.map((u, i) => ({ id: u.id, name: `Unit ${i + 1}: ${u.title}` }))];
}
function getDeck(id) {
  if (id === 'slang') {
    const cards = slangCards();
    const sents = cards.map((c) => ({ es: c.ex, en: c.exEn, kind: 'sent' }));
    const cloze = [];
    for (const c of cards) {
      const term = c.es.split(' / ')[0].replace(/[¿?¡!]/g, '');
      const i = c.ex.toLowerCase().indexOf(term.toLowerCase());
      if (i < 0 || term.length < 3) continue;
      const wrongs = sample(cards.filter((x) => x !== c && !x.es.includes(' ')), 3).map((x) => x.es.split(' / ')[0]);
      cloze.push([c.ex.slice(0, i) + '{' + c.ex.slice(i, i + term.length) + '}' + c.ex.slice(i + term.length), c.exEn, wrongs]);
    }
    return { id, name: 'Venezuelan slang', cards, words: cards, sents, cloze };
  }
  let ls;
  if (id === 'learned') { ls = LESSONS.filter((l) => isDone(l.id)); if (!ls.length) ls = [LESSONS[0]]; }
  else ls = unitById(id)?.lessons.map((l) => lessonById(l.id)) || [LESSONS[0]];
  const cards = ls.flatMap(lessonCards);
  return { id, name: deckList().find((d) => d.id === id)?.name || id, cards, words: cards.filter((c) => c.kind === 'word'), sents: cards.filter((c) => c.kind === 'sent'), cloze: ls.flatMap((l) => l.cloze) };
}
const curDeckId = () => { try { return localStorage.getItem('alecia.deck') || 'learned'; } catch { return 'learned'; } };
function gameDone(name, xpBonus = 5) { S.stats.games++; track('game', 1); return addXP(xpBonus, true); }

function gameShell(title, body) {
  const ov = $('#overlay'); ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess game"><div class="sesstop"><button class="x" aria-label="Close">${icon('x')}</button><h3 class="gtitle">${esc(title)}</h3><span class="ginfo"></span></div><div class="gbody">${body}</div></div>`;
  $('.x', ov).onclick = () => { stopLoops(); closeOverlay(); };
  return ov;
}
let loops = [];
const stopLoops = () => { loops.forEach((f) => f()); loops = []; };
function gameOver(title, lines, xp, again) {
  stopLoops();
  const ov = $('#overlay');
  confetti(80); sfx.win();
  ov.innerHTML = `<div class="sess done"><div class="donebox">${turpial(130, 'happy')}<h1>${esc(title)}</h1>${lines.map((l) => `<p class="mute">${l}</p>`).join('')}
    <div class="stats3"><div class="st xp"><b>${xp}</b><span>XP</span></div></div>
    <button class="btn primary big cont">Done</button><button class="btn ghost again">Play again</button></div></div>`;
  $('.cont', ov).onclick = closeOverlay; $('.again', ov).onclick = again;
  window.__game = { done: true };
}

// ---------- flashcards (SRS review + Quizlet-style study) ----------
function startReview() {
  const due = shuffle(srsDue());
  if (!due.length) { toast('No cards due. Study a deck instead.'); return startStudy(curDeckId()); }
  let i = 0, xp = 0;
  const ov = gameShell('Flashcard review', '<div class="fcwrap"></div>');
  const show = () => {
    if (i >= due.length) { const x = gameDone('review', Math.min(30, xp)); return gameOver('Review done', [`${due.length} cards reviewed`], x, startReview); }
    const c = due[i];
    $('.ginfo', ov).textContent = `${i + 1} / ${due.length}`;
    const lbl = (g) => { const tmp = { ...S.srs[c.es] }; const reps = tmp.reps + 1; const iv = g === 0 ? 0 : reps === 1 ? (g === 3 ? 3 : 1) : reps === 2 ? (g === 1 ? 3 : 6) : Math.round(tmp.ivl * (g === 1 ? 1.2 : g === 3 ? tmp.ease * 1.3 : tmp.ease)); return iv === 0 ? 'now' : iv + 'd'; };
    $('.fcwrap', ov).innerHTML = `<div class="fc" tabindex="0"><div class="face front">${spk(c.say || c.es)}<span class="es">${esc(c.es)}</span><small class="mute">tap to flip</small></div><div class="face back"><span class="en">${esc(c.en)}</span><span class="es small">${esc(c.es)}</span></div></div>
      <div class="grades hidden">${['Again', 'Hard', 'Good', 'Easy'].map((g, k) => `<button class="btn g${k}" data-g="${k}">${g}<small>${lbl(k)}</small></button>`).join('')}</div>`;
    speak(c.say || c.es);
    const fc = $('.fc', ov);
    fc.onclick = (e) => { if (e.target.closest('.spk')) return; fc.classList.toggle('flip'); $('.grades', ov).classList.remove('hidden'); };
    $$('.grades .btn', ov).forEach((b) => b.onclick = () => { const g = +b.dataset.g; srsGrade(c.es, g); if (g === 0) due.push(c); xp += g ? 2 : 0; sfx.tap(); save(); i++; show(); });
    window.__game = { solve: () => { fc.click(); $('.grades .g2', ov).click(); } };
  };
  show();
}
function startStudy(deckId) {
  const d = getDeck(deckId);
  let queue = shuffle(d.cards), i = 0, known = 0, seen = new Set();
  const ov = gameShell('Study: ' + d.name, '<div class="fcwrap"></div>');
  const show = () => {
    if (i >= queue.length || i >= 40) { const x = gameDone('study', Math.min(25, known * 2)); save(); return gameOver('Deck studied', [`${known} cards marked as known`], x, () => startStudy(deckId)); }
    const c = queue[i];
    $('.ginfo', ov).textContent = `${i + 1} / ${Math.min(queue.length, 40)}`;
    $('.fcwrap', ov).innerHTML = `<div class="fc"><div class="face front">${spk(c.say || c.es)}<span class="es">${esc(c.es)}</span>${c.level ? `<span class="lvl ${c.level}">${c.level}</span>` : ''}<small class="mute">tap to flip</small></div>
      <div class="face back"><span class="en">${esc(c.en)}</span>${c.ex ? `<p class="ex">${esc(c.ex)} ${spk(c.ex)}<br><small class="mute">${esc(c.exEn)}</small></p>` : ''}${c.note ? `<p class="mute">${esc(c.note)}</p>` : ''}</div></div>
      <div class="grades two"><button class="btn g0" data-k="0">Still learning</button><button class="btn g2" data-k="1">Know it</button></div>`;
    speak(c.say || c.es);
    if (c.kind === 'slang' && !seen.has(c.es)) { seen.add(c.es); S.stats.slang++; track('slang', 1); }
    const fc = $('.fc', ov);
    fc.onclick = (e) => { if (e.target.closest('.spk')) return; fc.classList.toggle('flip'); };
    $$('.grades .btn', ov).forEach((b) => b.onclick = () => {
      sfx.tap();
      if (b.dataset.k === '1') { known++; srsAdd(c, c.kind === 'slang' ? 'slang' : 'deck'); srsGrade(c.es, 2); } else { srsAdd(c, c.kind === 'slang' ? 'slang' : 'deck'); queue.push(c); }
      i++; show();
    });
    window.__game = { solve: () => $('.grades .g2', ov).click() };
  };
  show();
}

// ---------- match (timed) ----------
function startMatch(deckId) {
  const d = getDeck(deckId);
  const words = uniqBy(shuffle(d.words.length >= 12 ? d.words : d.cards), (c) => norm(c.en)).filter((c) => c.es.length < 34).slice(0, 12);
  const boards = [words.slice(0, 6), words.slice(6, 12)].filter((b) => b.length >= 3);
  let b = 0, misses = 0; const t0 = Date.now();
  const ov = gameShell('Match', '<div class="mboard"></div>');
  const tick = setInterval(() => { const s = (Date.now() - t0) / 1000; $('.ginfo', ov) && ($('.ginfo', ov).textContent = s.toFixed(1) + 's'); }, 100);
  loops.push(() => clearInterval(tick));
  const board = () => {
    if (b >= boards.length) {
      const secs = Math.round((Date.now() - t0) / 100) / 10 + misses; // each miss costs 1s
      const best = S.stats.matchBest;
      S.stats.match++; track('match', 1);
      if (!best || secs < best) S.stats.matchBest = secs;
      const x = gameDone('match', 10 + (best && secs < best ? 5 : 0));
      return gameOver(best && secs < best ? '¡Nuevo récord!' : '¡Listo!', [`Time: ${secs.toFixed(1)}s (misses add 1s each)`, best ? `Best: ${Math.min(best, secs).toFixed(1)}s` : ''], x, () => startMatch(deckId));
    }
    const cs = boards[b];
    const tiles = shuffle([...cs.map((c) => ({ k: c.es, t: c.es, es: true })), ...cs.map((c) => ({ k: c.es, t: c.en }))]);
    $('.mboard', ov).innerHTML = tiles.map((t) => `<button class="mtile ${t.es ? 'es' : ''}" data-k="${esc(t.k)}">${esc(t.t)}</button>`).join('');
    let sel = null, left = cs.length;
    $$('.mtile', ov).forEach((el) => el.onclick = () => {
      if (el.classList.contains('gone') || el === sel) return;
      if (el.classList.contains('es')) speak(el.dataset.k);
      if (!sel) { sel = el; el.classList.add('sel'); return; }
      if (sel.dataset.k === el.dataset.k && sel.classList.contains('es') !== el.classList.contains('es')) {
        sfx.good(); [sel, el].forEach((x) => { x.classList.remove('sel'); x.classList.add('gone'); }); left--; sel = null;
        if (!left) { b++; setTimeout(board, 300); }
      } else { sfx.bad(); misses++; const a = sel; [a, el].forEach((x) => x.classList.add('bad')); setTimeout(() => [a, el].forEach((x) => x.classList.remove('bad', 'sel')), 400); sel = null; }
    });
    window.__game = { solve: () => { for (const c of cs) { $$('.mtile', ov).filter((x) => x.dataset.k === c.es && !x.classList.contains('gone')).forEach((x) => x.click()); } } };
  };
  board();
}

// ---------- falling words (arcade) ----------
function startArcade(deckId) {
  const d = getDeck(deckId);
  const pool = uniqBy(d.words.length >= 8 ? d.words : d.cards, (c) => norm(c.en)).filter((c) => c.es.length < 28 && c.en.length < 40);
  let score = 0, lives = 3, speed = 0.9, y = 0, cur = null, running = true, last = performance.now();
  const ov = gameShell('Falling Words', `<div class="arena"><div class="faller"></div><div class="ground"></div></div><div class="achoices"></div>`);
  const info = () => { $('.ginfo', ov).innerHTML = `${score} pts · ${'<i class="life"></i>'.repeat(lives)}`; };
  const arena = $('.arena', ov), faller = $('.faller', ov);
  const spawn = () => {
    cur = pick(pool); y = 0;
    faller.textContent = cur.es; faller.style.left = (10 + Math.random() * 45) + '%'; faller.className = 'faller';
    const ch = shuffle([cur.en, ...distractors(cur, pool, 'en')]);
    $('.achoices', ov).innerHTML = ch.map((c) => `<button class="choice" data-c="${esc(c)}">${esc(c)}</button>`).join('');
    $$('.achoices .choice', ov).forEach((b) => b.onclick = () => answer(b.dataset.c === cur.en, b));
    window.__game = { solve: () => $$('.achoices .choice', ov).find((b) => b.dataset.c === cur.en).click() };
  };
  const answer = (ok, b) => {
    if (!running) return;
    if (ok) { score++; speed += 0.06; sfx.good(); speak(cur.say || cur.es); faller.classList.add('pop'); setTimeout(spawn, 150); }
    else { b && b.classList.add('bad'); miss(); }
    info();
  };
  const miss = () => { lives--; sfx.bad(); vibrate(80); arena.classList.add('shake'); setTimeout(() => arena.classList.remove('shake'), 300); if (lives <= 0) end(); else spawn(); info(); };
  const end = () => {
    running = false;
    const best = S.stats.arcadeBest; S.stats.arcadeBest = Math.max(best, score); track('arcade', score);
    const x = gameDone('arcade', Math.min(30, score));
    gameOver(score > best ? '¡Nuevo récord!' : 'Game over', [`Score: ${score}`, `Best: ${Math.max(best, score)}`], x, () => startArcade(deckId));
  };
  const frame = (t) => {
    if (!running) return;
    const dt = Math.min(50, t - last); last = t;
    y += speed * dt * 0.012; // percent of arena height
    faller.style.top = y + '%';
    if (y >= 88) miss();
    raf = requestAnimationFrame(frame);
  };
  let raf;
  loops.push(() => { running = false; cancelAnimationFrame(raf); });
  info(); spawn(); raf = requestAnimationFrame(frame);
}

// ---------- true / false blitz ----------
function startBlitz(deckId) {
  const d = getDeck(deckId);
  const pool = uniqBy(d.cards, (c) => norm(c.en)).filter((c) => c.es.length < 40);
  let score = 0, streak = 0, end = Date.now() + 60000, cur, shownEn, truth, running = true;
  const ov = gameShell('True or False', `<div class="blitz"><div class="timer"><i></i></div><div class="bq"><span class="es"></span><span class="eq">=</span><span class="en"></span></div><div class="tf"><button class="btn bad big f">False</button><button class="btn good big t">True</button></div></div>`);
  const next = () => {
    cur = pick(pool); truth = Math.random() < 0.5;
    shownEn = truth ? cur.en : pick(pool.filter((x) => norm(x.en) !== norm(cur.en))).en;
    $('.bq .es', ov).textContent = cur.es; $('.bq .en', ov).textContent = shownEn;
    $('.ginfo', ov).textContent = `${score} pts`;
    window.__game = { solve: () => $(truth ? '.tf .t' : '.tf .f', ov).click() };
  };
  const ans = (v) => {
    if (!running) return;
    if (v === truth) { score++; streak++; sfx.good(); if (streak % 5 === 0) { end += 3000; toast('+3 seconds'); } }
    else { streak = 0; sfx.bad(); vibrate(60); $('.bq', ov).classList.add('shake'); setTimeout(() => $('.bq', ov).classList.remove('shake'), 300); }
    next();
  };
  $('.tf .t', ov).onclick = () => ans(true); $('.tf .f', ov).onclick = () => ans(false);
  const tick = setInterval(() => {
    const left = end - Date.now();
    $('.timer i', ov).style.width = clamp(left / 600, 0, 100) + '%';
    if (left <= 0) {
      running = false; clearInterval(tick);
      const best = S.stats.blitzBest; S.stats.blitzBest = Math.max(best, score); track('blitz', score);
      const x = gameDone('blitz', Math.min(30, Math.round(score / 2)));
      gameOver(score > best ? '¡Nuevo récord!' : '¡Tiempo!', [`Score: ${score}`, `Best: ${Math.max(best, score)}`], x, () => startBlitz(deckId));
    }
  }, 100);
  loops.push(() => { running = false; clearInterval(tick); });
  next();
}

// ---------- session-based games ----------
function sessionGame(title, exs, deckId, again) {
  if (!exs.length) return toast('Not enough content in this deck yet.');
  runSession({
    title, mode: 'game', requeue: false, exs,
    onDone(r) { const x = gameDone(title, 5 + (r.perfect ? 5 : 0)); save(); return { xp: x + exs.length * 2 - r.mistakes * 2, title: r.perfect ? '¡Perfecto!' : '¡Bien hecho!', sub: `${title} · ${r.acc}% right`, retry: again }; },
  });
}
function startListening(deckId) {
  const d = getDeck(deckId), pool = d.cards;
  const cs = sample(d.cards.filter((c) => c.es.length < 60), 12);
  sessionGame('Listening', cs.map((c, i) => (i % 3 === 2 ? mk.listenType(c) : mk.listenPick(c, pool))), deckId, () => startListening(deckId));
}
function startBuilder(deckId) {
  const d = getDeck(deckId), pool = d.sents.length ? d.sents : d.cards;
  const cs = sample(pool.filter((c) => tokenize(c.es).length >= 2), 8);
  sessionGame('Sentence builder', cs.map((c, i) => (i % 4 === 3 ? mk.tilesEn(c, pool) : mk.tilesEs(c, pool))), deckId, () => startBuilder(deckId));
}
function startCloze(deckId) {
  const d = getDeck(deckId);
  sessionGame('Fill in the blank', sample(d.cloze, 10).map(mk.cloze), deckId, () => startCloze(deckId));
}
function startSpeak(deckId) {
  const d = getDeck(deckId);
  const cs = sample([...d.sents, ...d.words].filter((c) => !/^[a-z]{1,4}$/i.test(c.es) || c.kind === 'slang'), 6);
  sessionGame('Speak & repeat', cs.map(mk.speak), deckId, () => startSpeak(deckId));
}

// ---------- chats ----------
const chatUnlocked = (c) => unitUnlocked(unitById(c.unlock) || UNITS[0]);
function startChat(id) {
  const c = (window.CHATS || []).find((x) => x.id === id);
  let step = 0, mistakes = 0, showEn = false;
  const ov = $('#overlay'); ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess chat"><div class="wa-top"><button class="x" aria-label="Close">${icon('x')}</button><div class="wa-av">${esc(c.who[0])}</div><div><b>${esc(c.who)}</b><small>en línea</small></div><button class="entog">EN</button></div>
    <div class="wa-msgs"></div><div class="wa-opts"></div></div>`;
  $('.x', ov).onclick = closeOverlay;
  $('.entog', ov).onclick = (e) => { showEn = !showEn; e.target.classList.toggle('on', showEn); ov.querySelector('.chat').classList.toggle('showen', showEn); };
  const msgs = $('.wa-msgs', ov), opts = $('.wa-opts', ov);
  const time = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const bubble = (who, es, en) => {
    const b = document.createElement('div'); b.className = 'msg ' + who;
    b.innerHTML = `<span class="es">${tapWords(es)}</span><span class="en">${esc(en)}</span><small>${time()}</small>`;
    b.onclick = () => speak(es);
    msgs.appendChild(b); msgs.scrollTop = msgs.scrollHeight;
  };
  const typing = () => { const t = document.createElement('div'); t.className = 'msg them typing'; t.innerHTML = '<i></i><i></i><i></i>'; msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight; return t; };
  const run = () => {
    if (step >= c.steps.length) {
      S.stats.chats[c.id] = (S.stats.chats[c.id] || 0) + 1; track('chatstory', 1);
      const xp = addXP(Math.max(8, 20 - mistakes * 3)); save();
      setTimeout(() => gameOver('¡Chat completo!', [`${c.title} with ${esc(c.who)}`, mistakes ? `${mistakes} wrong pick${mistakes > 1 ? 's' : ''}` : 'No wrong picks'], xp, () => startChat(id)), 900);
      return;
    }
    const s = c.steps[step];
    if (s.them) {
      opts.innerHTML = '';
      const t = typing();
      setTimeout(() => { t.remove(); bubble('them', s.them[0], s.them[1]); speak(s.them[0]); sfx.tap(); step++; setTimeout(run, 500); }, 700 + Math.min(1500, s.them[0].length * 18));
      window.__game = { solve: () => {} };
    } else {
      const os = shuffle(s.you);
      opts.innerHTML = os.map((o, i) => `<button class="wa-opt" data-i="${i}"><span class="es">${esc(o.es)}</span><span class="en">${esc(o.en)}</span><span class="why"></span></button>`).join('');
      $$('.wa-opt', opts).forEach((b) => b.onclick = () => {
        const o = os[+b.dataset.i];
        if (o.ok) { sfx.good(); bubble('me', o.es, o.en); speak(o.es); toast(esc(o.fb), 2200); step++; opts.innerHTML = ''; setTimeout(run, 600); }
        else { sfx.bad(); vibrate(60); mistakes++; b.classList.add('bad'); $('.why', b).textContent = o.fb; }
      });
      window.__game = { solve: () => $$('.wa-opt', opts)[os.findIndex((o) => o.ok)].click() };
    }
  };
  run();
}

// ---------- stories ----------
function startStory(id) {
  const s = (window.STORIES || []).find((x) => x.id === id);
  let i = 0, q = 0, right = 0;
  const ov = $('#overlay'); ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess story"><div class="sesstop"><button class="x" aria-label="Close">${icon('x')}</button><div class="bar"><i></i></div></div><div class="story-body"><h2>${esc(s.title)}</h2><div class="lines"></div></div><div class="foot"><div class="fb"></div><button class="btn primary check">Continue</button></div></div>`;
  $('.x', ov).onclick = closeOverlay;
  const lines = $('.lines', ov), btn = $('.check', ov), total = s.lines.length + s.qs.length;
  const bar = () => { $('.bar i', ov).style.width = ((i + q) / total) * 100 + '%'; };
  const addLine = () => {
    const [es, en] = s.lines[i];
    const p = document.createElement('p'); p.className = 'sline';
    p.innerHTML = `${spk(es)}<span class="es">${tapWords(es)}</span><span class="en">${esc(en)}</span>`;
    p.onclick = (e) => { if (!e.target.closest('.spk')) p.classList.toggle('showen'); };
    lines.appendChild(p); p.scrollIntoView({ behavior: 'smooth', block: 'end' });
    speak(es); i++; bar();
  };
  const ask = () => {
    if (q >= s.qs.length) {
      S.stats.stories[s.id] = (S.stats.stories[s.id] || 0) + 1; track('chatstory', 1);
      const xp = addXP(10 + right * 3); save();
      return gameOver('¡Cuento terminado!', [`${right} of ${s.qs.length} questions right`], xp, () => startStory(id));
    }
    const [qq, ok, ...wrong] = s.qs[q];
    const ch = shuffle([ok, ...wrong]);
    $('.story-body', ov).innerHTML = `<h2 class="q">${esc(qq)} ${spk(qq)}</h2><div class="choices">${ch.map((c, k) => `<button class="choice" data-k="${k}">${esc(c)}</button>`).join('')}</div>`;
    speak(qq);
    btn.style.display = 'none';
    $$('.choice', ov).forEach((b) => b.onclick = () => {
      const good = ch[+b.dataset.k] === ok;
      if (good) { right++; sfx.good(); b.classList.add('ok'); } else { sfx.bad(); b.classList.add('bad'); $$('.choice', ov).find((x) => x.textContent === ok).classList.add('ok'); }
      $$('.choice', ov).forEach((x) => x.disabled = true);
      q++; bar(); setTimeout(ask, 1100);
    });
    window.__game = { solve: () => $$('.choice', ov).find((x) => x.textContent === ok).click() };
  };
  btn.onclick = () => { if (i < s.lines.length) addLine(); else ask(); };
  window.__game = { solve: () => btn.click() };
  addLine();
}
