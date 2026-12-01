// Screens, icons, mascot, navigation, init.
'use strict';

// ---------- icons (24x24, currentColor) ----------
const ICONS = {
  flame: '<path d="M12 2c1 4 5 5.5 5 10.5A5 5 0 0 1 7 12.5c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path fill="#fff" opacity=".55" d="M12 6a6 6 0 0 0 0 12V6z"/>',
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  star: '<path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z"/>',
  speaker: '<path d="M3 9v6h4l5 4V5L7 9zM15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M3 9v6h4l5 4V5L7 9z"/>',
  turtle: '<ellipse cx="11" cy="13" rx="7" ry="5"/><circle cx="19.5" cy="12" r="2.3"/><path d="M5 17l-1 3M9 18v3M14 18v3M17 16l1 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  check: '<path d="M4 12.5 9.5 18 20 6" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  chest: '<path d="M3 10h18v10H3z"/><path d="M3 10a9 5 0 0 1 18 0"/><rect x="10.5" y="11" width="3" height="4" rx="1" fill="#fff"/>',
  trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0zM4 4h3v3a3 3 0 0 1-3-3zM20 4h-3v3a3 3 0 0 0 3-3zM10 14h4v3h-4zM7 18h10v3H7z"/>',
  crown: '<path d="M3 18 2 7l5 4 5-7 5 7 5-4-1 11z"/>',
  book: '<path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-5v16a2 2 0 0 1 2-2h3z"/>',
  chat: '<path d="M4 4h16v11H9l-5 4z"/>',
  target: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="12" cy="12" r="1.8"/>',
  ice: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2.5" fill="none"/>',
  path: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M6 15V9a3 3 0 0 1 3-3h6" stroke="currentColor" stroke-width="2.5" fill="none"/>',
  cards: '<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  scroll: '<path d="M6 3h12v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h12v1a1 1 0 0 0 2 0V3"/>',
  user: '<circle cx="12" cy="8" r="4.5"/><path d="M3 21a9 7 0 0 1 18 0z"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  gear: '<circle cx="12" cy="12" r="3.2" fill="#fff"/><path d="M12 2l2 3 3.5-1 .5 3.5 3 2-2 3 2 3-3 2-.5 3.5-3.5-1-2 3-2-3-3.5 1L6 17l-3-2 2-3-2-3 3-2 .5-3.5 3.5 1z" fill-rule="evenodd"/>',
  shop: '<path d="M4 9h16l-1 12H5zM8 9V7a4 4 0 0 1 8 0v2" stroke="currentColor" stroke-width="0" /><path d="M8 9V7a4 4 0 0 1 8 0v2" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  bell: '<path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0"/>',
  sync: '<path d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2.3-2.3A5.5 5.5 0 0 0 6.5 12zM20 12a8 8 0 0 1-14 5l-2 2v-6h6l-2.3 2.3a5.5 5.5 0 0 0 9.8-3.3z"/>',
  ear: '<path d="M8 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  puzzle: '<path d="M4 7h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4v-4a2 2 0 1 0 0-4z"/>',
  rain: '<path d="M7 3v5M12 2v4M17 4v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="12" width="14" height="8" rx="3"/>',
  tf: '<path d="M3 12l4 4 6-8" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M15 9l6 6M21 9l-6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  blank: '<rect x="3" y="9" width="5" height="6" rx="1"/><rect x="16" y="9" width="5" height="6" rx="1"/><path d="M10 15h4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls} ic-${n}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ---------- mascot: turpial (Venezuela's national bird), original art ----------
function turpial(size = 96, mood = 'normal') {
  const eye = mood === 'happy' ? '<path d="M70 36q5-6 10 0" stroke="#1a1a1a" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
    : mood === 'sad' ? '<circle cx="75" cy="38" r="5.5" fill="#fff"/><circle cx="76" cy="40" r="3.2" fill="#1a1a1a"/><path d="M68 29l12 3" stroke="#1a1a1a" stroke-width="2.5" stroke-linecap="round"/>'
    : '<circle cx="75" cy="37" r="6" fill="#fff"/><circle cx="76.5" cy="37.5" r="3.6" fill="#1a1a1a"/><circle cx="77.8" cy="36" r="1.2" fill="#fff"/>';
  const mouth = mood === 'talk' ? '<path d="M88 46l18 4-18 6z" fill="#8e98a3"/><path d="M88 50l14 2" stroke="#5b636c" stroke-width="1.5"/>' : '<path d="M88 41l20 6-20 5z" fill="#8e98a3"/><path d="M88 46.5l18 0.8" stroke="#5b636c" stroke-width="1.4"/>';
  return `<svg class="turpial" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <path d="M30 78 6 96l6 4 22-12z" fill="#1a1a1a"/>
    <ellipse cx="60" cy="74" rx="36" ry="34" fill="#ff8a00"/>
    <ellipse cx="66" cy="84" rx="20" ry="16" fill="#ffb347" opacity=".7"/>
    <circle cx="66" cy="40" r="25" fill="#1a1a1a"/>
    <path d="M44 48q22 26 40 0" fill="#1a1a1a"/>
    <path d="M41 32q-4 14 6 24l-6 2q-8-14 0-26z" fill="#ff8a00"/>
    <ellipse cx="44" cy="80" rx="15" ry="23" transform="rotate(-18 44 80)" fill="#1a1a1a"/>
    <path d="M36 70q8 6 16 4l-2 6q-9 1-15-5z" fill="#fff"/>
    <ellipse cx="75" cy="37" rx="11" ry="9.5" fill="#1e7bff"/>
    ${eye}${mouth}
    <path d="M52 106v8M68 106v8M48 114h8M64 114h8" stroke="#6b7480" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// ---------- top bar ----------
function renderTop() {
  const t = $('#top'); if (!t) return;
  const today = S.days[dayKey()] || 0, goal = S.settings.goal, pct = Math.min(1, today / goal);
  const practicedToday = S.streak.last === dayKey();
  t.innerHTML = `<div class="tb streak ${practicedToday ? 'lit' : ''}" title="Streak">${icon('flame')}<b>${S.streak.count}</b></div>
    <div class="tb coins" title="Coins">${icon('coin')}<b>${S.coins}</b></div>
    <div class="tb lvl" title="Level">${icon('bolt')}<b>Lv ${levelOf(S.xp)}</b></div>
    <div class="tb goal" title="Daily goal"><svg viewBox="0 0 36 36" class="ring"><circle cx="18" cy="18" r="15" class="bg"/><circle cx="18" cy="18" r="15" class="fg" style="stroke-dasharray:${(pct * 94.2).toFixed(1)} 94.2"/></svg><b>${today}/${goal}</b></div>
    ${boostOn() ? `<div class="tb boost">2x</div>` : ''}`;
}

// ---------- tabs ----------
let TAB = 'learn';
function go(tab) { TAB = tab; $$('.nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab)); renderAll(); $('#main').scrollTop = 0; window.scrollTo(0, 0); }
function renderAll() { ensureChallenges(); renderTop(); const m = $('#main'); if (!m) return; m.innerHTML = SCREENS[TAB](); bindMain(); updateQuestDot(); applyTheme(); }

const SCREENS = {
  learn() {
    const w = wotdFor();
    const today = S.days[dayKey()] || 0;
    const evening = new Date().getHours() >= 19 && S.streak.last !== dayKey();
    let html = '';
    if (evening) html += `<div class="banner warn">${icon('bell')} You haven't practiced today. A quick lesson keeps your ${S.streak.count || ''} streak going.</div>`;
    if (S.streak.lost && S.streak.lostOn === dayKey() && S.streak.count <= 1) html += `<div class="banner">${icon('flame')} You lost a ${S.streak.lost} day streak. Repair it in the shop for 300 coins.</div>`;
    if (w) html += `<div class="card wotd" data-act="wotd">${icon('star')}<div><small>Palabra del día</small><b class="es">${esc(w.es)}</b><span class="mute">${esc(w.en)}</span></div>${spk(w.say || w.es)}</div>`;
    const due = srsDue().length;
    if (due) html += `<div class="card mini" data-act="review">${icon('cards')}<div><b>${due} flashcards due</b><span class="mute">Review keeps words from slipping away</span></div><span class="chev">›</span></div>`;
    html += UNITS.map((u, ui) => {
      const unlocked = unitUnlocked(u), allDone = unitDone(u), crowned = S.tests[u.id];
      const nodes = u.lessons.map((l, li) => {
        const L = lessonById(l.id), done = isDone(l.id), open = lessonUnlocked(L);
        const isNext = open && !done;
        const off = [0, 1, 2, 1, 0, -1][li % 6];
        return `<div class="nodewrap" style="--off:${off}"><button class="node ${done ? 'done' : ''} ${open ? '' : 'locked'} ${isNext ? 'next' : ''}" data-lesson="${l.id}" style="--uc:${u.color}" aria-label="${esc(l.title)}">${done ? icon('check') : open ? icon('star') : icon('lock')}</button>${isNext ? '<span class="start">START</span>' : ''}<span class="nlabel">${esc(l.title)}</span></div>`;
      }).join('');
      const test = `<div class="nodewrap" style="--off:0"><button class="node test ${crowned ? 'done' : ''} ${allDone ? '' : 'locked'}" data-test="${u.id}" style="--uc:${u.color}">${icon(crowned ? 'crown' : 'trophy')}</button><span class="nlabel">${crowned ? 'Crown ' + crowned + '%' : 'Unit test'}</span></div>`;
      return `<section class="unit ${unlocked ? '' : 'ulocked'}"><div class="uhead" style="--uc:${u.color}"><div><small>UNIT ${ui + 1}</small><h2>${esc(u.title)}</h2><p>${esc(u.desc)}</p></div>${unlocked ? `<button class="guide" data-guide="${u.id}">${icon('book')}</button>` : `<button class="jump" data-testout="${u.id}">Jump here</button>`}</div>
        <div class="path">${ui % 2 === 0 ? `<div class="pathbird">${turpial(80, allDone ? 'happy' : 'normal')}</div>` : ''}${nodes}${test}</div></section>`;
    }).join('');
    return html;
  },
  practice() {
    const dk = curDeckId();
    const due = srsDue().length;
    const games = [
      ['review', 'cards', 'Flashcards', due ? `${due} due for review` : 'Spaced repetition review', '#1e88e5'],
      ['study', 'book', 'Study deck', 'Quizlet-style flip cards', '#7e57c2'],
      ['match', 'puzzle', 'Match', S.stats.matchBest ? `Best ${S.stats.matchBest.toFixed(1)}s` : 'Race the clock', '#ff8a00'],
      ['listening', 'ear', 'Listening', 'Hear it, pick it, type it', '#00acc1'],
      ['builder', 'chat', 'Sentence builder', 'Arrange the word tiles', '#43a047'],
      ['cloze', 'blank', 'Fill in the blank', 'Conjugations in real sentences', '#f4511e'],
      ['arcade', 'rain', 'Falling Words', `Best ${S.stats.arcadeBest}`, '#e53935'],
      ['blitz', 'tf', 'True or False', `60s blitz · best ${S.stats.blitzBest}`, '#8e24aa'],
      ['speak', 'mic', 'Speak & repeat', 'Say it, your phone checks it', '#3949ab'],
    ];
    return `<h1 class="ttl">Practice</h1>
      <label class="deckpick">Deck <select id="deck">${deckList().map((d) => `<option value="${d.id}" ${d.id === dk ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
      <p class="mute small">${getDeck(dk).cards.length} cards in this deck · ${Object.keys(S.srs).length} in your flashcards</p>
      <div class="ggrid">${games.map(([id, ic, name, sub, col]) => `<button class="gcard" data-game="${id}" style="--gc:${col}">${icon(ic)}<b>${name}</b><small>${esc(sub)}</small></button>`).join('')}</div>`;
  },
  stories() {
    const chats = window.CHATS || [], stories = window.STORIES || [];
    const row = (x, kind) => { const open = kind === 'chat' ? chatUnlocked(x) : chatUnlocked(x); const done = (kind === 'chat' ? S.stats.chats : S.stats.stories)[x.id];
      const ui = UNITS.findIndex((u) => u.id === x.unlock) + 1;
      return `<button class="srow ${open ? '' : 'locked'}" data-${kind}="${x.id}" ${open ? '' : 'disabled'}><div class="sav ${kind}">${kind === 'chat' ? esc(x.who[0]) : icon('book')}</div><div><b>${esc(x.title)}</b><small>${open ? esc(x.desc) : 'Unlocks at Unit ' + ui}</small></div>${done ? icon('check', 'okc') : open ? '<span class="chev">›</span>' : icon('lock')}</button>`; };
    return `<h1 class="ttl">Chats</h1><p class="mute small">WhatsApp-style conversations. Pick the best reply. Tap EN to see English.</p>${chats.map((c) => row(c, 'chat')).join('')}
      <h1 class="ttl">Stories</h1><p class="mute small">Listen line by line, tap a line for English, then answer questions.</p>${stories.map((s) => row(s, 'story')).join('')}`;
  },
  quests() {
    const ch = (c, weekly) => { const done = c.prog >= c.goal; return `<div class="quest ${c.claimed ? 'claimed' : ''}"><div class="qtxt"><b>${esc(chText(c, weekly))}</b><div class="qbar"><i style="width:${Math.min(100, (c.prog / c.goal) * 100)}%"></i><span>${Math.min(c.prog, c.goal)} / ${c.goal}</span></div></div>
      ${c.claimed ? icon('check', 'okc') : `<button class="chest ${done ? 'ready' : ''}" data-claim="${weekly ? 'w' : 'd'}:${c.id}" ${done ? '' : 'disabled'}>${icon('chest')}</button>`}</div>`; };
    const hrsLeft = 24 - new Date().getHours();
    return `<h1 class="ttl">Daily quests <small class="mute">${hrsLeft}h left</small></h1>${S.ch.daily.list.map((c) => ch(c, false)).join('')}
      <h1 class="ttl">Weekly quests</h1><p class="mute small">Weekly chests include a streak freeze.</p>${S.ch.weekly.list.map((c) => ch(c, true)).join('')}
      <h1 class="ttl">Badges <small class="mute">${Object.keys(S.badges).length} / ${BADGES.length}</small></h1>
      <div class="badges">${BADGES.map((b) => `<div class="badge ${S.badges[b.id] ? 'got' : ''}">${icon(b.ic)}<b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`).join('')}</div>`;
  },
  me() {
    const lv = levelOf(S.xp), lo = levelXP(lv), hi = levelXP(lv + 1);
    const days = [...Array(14)].map((_, i) => addDays(dayKey(), i - 13));
    const vals = days.map((d) => S.days[d] || 0), max = Math.max(S.settings.goal, ...vals);
    const thisW = vals.slice(7).reduce((a, b) => a + b, 0), lastW = vals.slice(0, 7).reduce((a, b) => a + b, 0);
    const bars = vals.slice(7).map((v, i) => { const prev = vals[i]; const d = days[i + 7]; const lbl = 'SMTWTFS'[new Date(d + 'T12:00').getDay()];
      return `<div class="bcol"><div class="bstack"><i class="prev" style="height:${(prev / max) * 100}%"></i><i class="cur ${S.streak.frozen.includes(d) ? 'frozen' : ''}" style="height:${(v / max) * 100}%"></i></div><small>${lbl}</small></div>`; }).join('');
    const words = Object.keys(S.srs).length, mastered = Object.values(S.srs).filter((c) => c.ivl >= 21).length;
    const shopItems = [
      ['freeze', 'ice', 'Streak freeze', `Protects a missed day. You have ${S.streak.freezes}/2.`, 100, S.streak.freezes >= 2],
      ['boost', 'bolt', 'Double XP', '15 minutes of 2x XP', 150, boostOn()],
      ['repair', 'flame', 'Streak repair', S.streak.lost && S.streak.count <= 1 && S.streak.lostOn && daysBetween(S.streak.lostOn, dayKey()) <= 2 ? `Restore your ${S.streak.lost} day streak` : 'Only after losing a streak (2 days to use)', 300, !(S.streak.lost && S.streak.count <= 1 && S.streak.lostOn && daysBetween(S.streak.lostOn, dayKey()) <= 2)],
      ...[['caribe', 'Caribe theme', 'Turquoise sea'], ['atardecer', 'Atardecer theme', 'Sunset pink and gold'], ['noche', 'Noche theme', 'Dark mode']].map(([id, n, d]) => ['theme:' + id, 'star', n, S.shop.themes.includes(id) ? (S.shop.theme === id ? 'In use · tap to go back to default' : 'Owned · tap to use') : d, S.shop.themes.includes(id) ? 0 : 200, false]),
    ];
    const pushOn = (() => { try { return localStorage.getItem('alecia.push') === '1'; } catch { return false; } })();
    return `<div class="prof">${turpial(90, 'happy')}<div><h1>Nivel ${lv}</h1><div class="qbar"><i style="width:${((S.xp - lo) / (hi - lo)) * 100}%"></i><span>${S.xp - lo} / ${hi - lo} XP</span></div><small class="mute">${S.xp} total XP</small></div></div>
      <div class="statgrid"><div>${icon('flame')}<b>${S.streak.count}</b><small>streak · best ${S.streak.best}</small></div><div>${icon('book')}<b>${words}</b><small>words · ${mastered} mastered</small></div><div>${icon('star')}<b>${S.stats.lessons}</b><small>lessons · ${S.stats.perfect} perfect</small></div><div>${icon('mic')}<b>${S.stats.speak}</b><small>phrases spoken</small></div></div>
      <h2 class="ttl">This week <small class="mute">${thisW} XP vs ${lastW} last week ${thisW >= lastW ? '▲' : '▼'}</small></h2><div class="wchart">${bars}</div><p class="mute small"><i class="key cur"></i> this week <i class="key prev"></i> last week</p>
      <h2 class="ttl">Shop <small class="mute">${icon('coin')} ${S.coins}</small></h2>
      <div class="shop">${shopItems.map(([id, ic, n, d, cost, dis]) => `<button class="sitem" data-buy="${id}" ${dis ? 'disabled' : ''}>${icon(ic)}<div><b>${n}</b><small>${esc(d)}</small></div><span class="price">${cost ? icon('coin') + cost : ''}</span></button>`).join('')}</div>
      <h2 class="ttl">Settings</h2>
      <div class="set"><label>Daily XP goal <select id="goal">${[30, 50, 80, 120, 160].map((g) => `<option ${g === S.settings.goal ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label>Sound effects <input type="checkbox" id="snd" ${S.settings.sound ? 'checked' : ''}></label>
        <p class="mute" id="audiodl">${audioDL.total ? (audioDL.done ? `Offline audio: all ${audioDL.total} clips saved on this phone` : `Offline audio: ${audioDL.have} of ${audioDL.total} clips downloaded`) : 'Offline audio: checking...'}</p><label>Audio speed <select id="rate">${[[0.8, 'Slower'], [1, 'Normal'], [1.15, 'Faster']].map(([v, n]) => `<option value="${v}" ${v === S.settings.rate ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <h2 class="ttl">Reminders</h2>
      <p class="mute small">Word of the day at 9am and a practice nudge at 7pm (skipped if you already practiced). Sent by the GitHub job in alecia-data.</p>
      <button class="btn ${pushOn ? 'ghost' : 'primary'}" data-act="push">${icon('bell')} ${pushOn ? 'Re-register reminders' : 'Turn on reminders'}</button> <span class="mute small" id="pushmsg"></span>
      <h2 class="ttl">GitHub sync</h2>
      <p class="mute small">Progress saves to <b>${REPO}</b> (private), like FitApp. Paste a fine-grained token with Contents read and write on that repo. It stays on this device.</p>
      <div class="row"><input id="tok" type="password" placeholder="github_pat_..." value="${esc(token())}"><button class="btn" data-act="tok">Save</button><button class="btn" data-act="sync">${icon('sync')}</button></div>
      <p class="mute small" id="syncmsg">${esc(syncStatus)}</p>
      <h2 class="ttl">Backup</h2><div class="row"><button class="btn ghost" data-act="export">Export</button><button class="btn ghost" data-act="import">Import</button><button class="btn ghost danger" data-act="reset">Reset</button></div>
      <p class="mute small center">Alecia · ${UNITS.length} units · ${LESSONS.length} lessons · ${(window.SLANG || []).length} slang words</p>`;
  },
};

// ---------- event binding ----------
function bindMain() {
  const m = $('#main');
  m.onclick = (e) => {
    const t = e.target.closest('button, [data-act]');
    if (!t) return;
    const d = t.dataset;
    if (d.say !== undefined) { e.stopPropagation(); speak(d.say, { slow: !!d.slow }); return; }
    if (d.lesson) { const l = lessonById(d.lesson); if (!lessonUnlocked(l)) { toast('Finish the previous lesson first, or use Jump here.'); return; } startLesson(d.lesson); return; }
    if (d.test) { if (t.classList.contains('locked')) { toast('Finish every lesson in this unit to take the test.'); return; } startTest(d.test); return; }
    if (d.testout) { if (confirm('Take a test to skip ahead? Score 80% to unlock this unit and everything before it.')) startTest(d.testout, true); return; }
    if (d.guide) return showGuide(d.guide);
    if (d.game) return GAMES[d.game](curDeckId());
    if (d.chat) return startChat(d.chat);
    if (d.story) return startStory(d.story);
    if (d.claim) { const [w, id] = d.claim.split(':'); claim(w === 'w', id); renderAll(); return; }
    if (d.buy) return buy(d.buy);
    if (d.act) return ACTS[d.act](t);
  };
  const deck = $('#deck'); if (deck) deck.onchange = () => { try { localStorage.setItem('alecia.deck', deck.value); } catch {} renderAll(); };
  const goal = $('#goal'); if (goal) goal.onchange = () => { S.settings.goal = +goal.value; S.ch.daily = null; save(); renderAll(); };
  const snd = $('#snd'); if (snd) snd.onchange = () => { S.settings.sound = snd.checked; save(); };
  const rate = $('#rate'); if (rate) rate.onchange = () => { S.settings.rate = +rate.value; save(); };
}
const GAMES = { review: startReview, study: startStudy, match: startMatch, listening: startListening, builder: startBuilder, cloze: startCloze, arcade: startArcade, blitz: startBlitz, speak: startSpeak };
const ACTS = {
  wotd() { const w = wotdFor(); if (!w) return; speak(w.say || w.es); showWotd(w); },
  review: () => startReview(),
  async push() { $('#pushmsg').textContent = 'Working...'; try { $('#pushmsg').textContent = await enablePush(); } catch (e) { $('#pushmsg').textContent = 'Failed: ' + e.message; } },
  tok() { try { localStorage.setItem('alecia.token', $('#tok').value.trim()); } catch {} $('#syncmsg').textContent = 'Token saved. Syncing...'; ACTS.sync(); },
  async sync() { $('#syncmsg').textContent = 'Syncing...'; const changed = await pullProgress(); if (!changed) await pushProgress(); $('#syncmsg').textContent = syncStatus; if (changed) renderAll(); },
  export() { const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `alecia-progress-${dayKey()}.json`; a.click(); },
  import() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = async () => { try { const s = JSON.parse(await i.files[0].text()); if (!s.v) throw 0; S = deepMerge(DEFAULT_STATE(), s); save(); renderAll(); toast('Progress imported.'); } catch { toast('That file is not an Alecia backup.'); } }; i.click(); },
  reset() { if (confirm('Erase all progress on this device? Your GitHub copy is not touched until the next save.') && confirm('Really erase everything?')) { S = DEFAULT_STATE(); save(false); renderAll(); } },
};
function buy(id) {
  const st = S.streak;
  const costs = { freeze: 100, boost: 150, repair: 300 };
  if (id.startsWith('theme:')) {
    const th = id.slice(6);
    if (S.shop.themes.includes(th)) { S.shop.theme = S.shop.theme === th ? 'default' : th; save(); return renderAll(); }
    if (S.coins < 200) return toast('Not enough coins.');
    if (!confirm('Buy this theme for 200 coins?')) return;
    S.coins -= 200; S.shop.themes.push(th); S.shop.theme = th; sfx.coin(); save(); return renderAll();
  }
  const c = costs[id];
  if (S.coins < c) return toast('Not enough coins.');
  if (id === 'freeze') st.freezes++;
  if (id === 'boost') S.shop.boostUntil = Date.now() + 15 * 60000;
  if (id === 'repair') { st.count = st.lost + (st.last === dayKey() ? 1 : 0); st.best = Math.max(st.best, st.count); st.lost = 0; st.lostOn = null; if (st.last !== dayKey()) st.last = addDays(dayKey(), -1); }
  S.coins -= c; sfx.coin(); confetti(40); toast('Purchased!'); save(); renderAll();
}
function applyTheme() { document.documentElement.dataset.theme = S.shop.theme || 'default'; }

function showGuide(uid) {
  const u = unitById(uid), ov = $('#overlay'); ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess guidev"><div class="sesstop"><button class="x">${icon('x')}</button><h3 class="gtitle">${esc(u.title)} guidebook</h3></div><div class="gbody">
    ${u.lessons.map((l) => `<div class="gl"><h3>${esc(l.title)}</h3><p class="tipt">${esc(l.tip || '')}</p>${l.sentences.map((s) => `<p class="gs">${spk(s[2] || s[0])}<span class="es">${esc(s[0])}</span><br><small class="mute">${esc(s[1])}</small></p>`).join('')}</div>`).join('')}</div></div>`;
  $('.x', ov).onclick = closeOverlay;
}
function showWotd(w) {
  const ov = $('#overlay'); ov.className = 'overlay on';
  ov.innerHTML = `<div class="sess tipview"><div class="sesstop"><button class="x">${icon('x')}</button></div><div class="donebox">${turpial(110, 'talk')}<small class="mute">PALABRA DEL DÍA</small><h1 class="es">${esc(w.es)} ${spk(w.say || w.es)}</h1><p class="big">${esc(w.en)}</p>
    ${w.ex ? `<div class="bubble"><p class="es">${esc(w.ex)} ${spk(w.ex)}</p><small class="mute">${esc(w.exEn || '')}</small></div>` : ''}<button class="btn primary big add">Add to flashcards</button></div></div>`;
  $('.x', ov).onclick = closeOverlay;
  $('.add', ov).onclick = () => { if (srsAdd({ es: w.es, en: w.en, say: w.say })) { toast('Added to flashcards.'); addXP(2, true); } else toast('Already in your flashcards.'); closeOverlay(); };
}

// ---------- init ----------
async function init() {
  document.body.innerHTML = `<header id="top"></header><main id="main"></main>
    <nav class="nav">${[['learn', 'path', 'Learn'], ['practice', 'cards', 'Practice'], ['stories', 'chat', 'Chats'], ['quests', 'scroll', 'Quests'], ['me', 'user', 'Me']].map(([t, ic, n]) => `<button data-tab="${t}" id="nav-${t}" class="${t === TAB ? 'on' : ''}">${icon(ic)}<span>${n}</span></button>`).join('')}</nav>
    <div id="overlay" class="overlay"></div>`;
  // one handler for every speaker button, intro row and tappable word inside lessons, games, chats and stories
  $('#overlay').addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]');
    if (!b) { hideHint(); return; }
    e.stopPropagation(); e.preventDefault();
    speak(b.dataset.say, { slow: !!b.dataset.slow });
    b.classList.add('said'); setTimeout(() => b.classList.remove('said'), 300);
    if (b.dataset.hint !== undefined) showHint(b); else hideHint();
  }, true);
  document.addEventListener('scroll', hideHint, true);
  $$('.nav button').forEach((b) => b.onclick = () => go(b.dataset.tab));
  applyTheme();
  await loadWotd();
  checkStreak(); ensureChallenges(); save(false);
  renderAll();
  const q = new URLSearchParams(location.search);
  if (q.get('wotd')) { history.replaceState(null, '', location.pathname); const w = wotdFor(); if (w) showWotd(w); }
  if (q.get('tab') && SCREENS[q.get('tab')]) go(q.get('tab'));
  if (token()) { pullProgress().then((changed) => { if (changed) { checkStreak(); renderAll(); } }); checkPushHealth(); }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  setTimeout(() => preloadAudio(() => { const el = document.getElementById('audiodl'); if (el) el.textContent = audioDL.done ? `Offline audio: all ${audioDL.total} clips saved on this phone` : `Offline audio: ${audioDL.have} of ${audioDL.total} clips downloaded`; }), 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && token()) pushProgress(); });
}
document.addEventListener('DOMContentLoaded', init);
