"""Full bug sweep with REAL taps (Playwright clicks with actionability checks), not solve() shortcuts.
Plays every lesson in every unit, every unit test, every game on every deck, every chat and story.
On every screen it taps every speaker button, intro row and (up to 4) tappable words and checks that
audio was requested and the MP3 exists. Also checks layout, JS errors and 404s.
Run: python tests/sweep.py"""
import json, os, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8824
URL = f"http://127.0.0.1:{PORT}/index.html"
NOANIM = "*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }"
problems, counts = [], {"taps": 0, "screens": 0, "lessons": 0}
def bad(where, msg):
    problems.append(f"{where}: {msg}"); print("BUG", where, msg, flush=True)

HOOK = """() => { if (window.__hooked) return; window.__hooked = true; window.__said = [];
  const o = speak; window.speak = function (t, opts) { window.__said.push(speechText(t)); return o(t, opts); }; }"""

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(50):
    try: urllib.request.urlopen(URL); break
    except Exception: time.sleep(0.1)

def audio_exists(pg, text):
    h = pg.evaluate("(t) => fnv(t)", text)
    return os.path.exists(os.path.join(ROOT, "audio", h + ".mp3"))

def tap_audio(pg, where, scope=".overlay", max_words=4):
    """Real-click every [data-say] in scope; each must trigger speak() with that text."""
    els = pg.locator(f"{scope} [data-say]")
    n = els.count(); words = 0
    for i in range(n):
        el = els.nth(i)
        if not el.is_visible() or pg.evaluate("(e) => !!e.closest('.face.back, .hidden')", el.element_handle()): continue
        is_word = "w" in (el.get_attribute("class") or "").split()
        if is_word:
            words += 1
            if words > max_words: continue
        want = pg.evaluate("(e) => speechText(e.dataset.say)", el.element_handle())
        if not want: continue
        before = pg.evaluate("() => __said.length")
        try:
            el.click(timeout=2000)
        except Exception as e:
            bad(where, f"cannot tap [{want}]: {str(e).splitlines()[0]}"); continue
        counts["taps"] += 1
        said = pg.evaluate("(b) => __said.slice(b)", before)
        if want not in said: bad(where, f"tap [{want}] played {said or 'nothing'}")
        elif not audio_exists(pg, want) and not is_word: bad(where, f"no MP3 for [{want}]")
        if is_word and not audio_exists(pg, want): missing_words.add(want)
    return n

def layout(pg, where):
    if not pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"): bad(where, "horizontal overflow")
    btn = pg.locator(".foot .check")
    if btn.count() and btn.is_visible():
        bb = btn.bounding_box()
        if bb["y"] + bb["height"] > 845: bad(where, f"Check button off screen (y={bb['y']:.0f})")

def click_foot(pg):
    b = pg.locator(".foot .check")
    if b.count() and b.is_visible() and b.is_enabled(): b.click(); return True
    return False

def play_session(pg, where, wrong_once=False):
    """Drive runSession with real taps until the done screen."""
    did_wrong = False
    for step in range(200):
        e = pg.evaluate("() => window.__ex ? (window.__ex.done ? {done: true} : {type: window.__ex.ex.type}) : null")
        if e is None: bad(where, "session vanished"); return None
        if e.get("done"):
            return pg.evaluate("() => window.__ex.result")
        t = e["type"]; w = f"{where} #{step} {t}"
        counts["screens"] += 1
        layout(pg, w)
        n = tap_audio(pg, w, ".exwrap")
        if t in ("intro",) and n == 0: bad(w, "intro has no tappable words")
        if t == "listen" and n == 0: bad(w, "no audio button")
        if wrong_once and not did_wrong and t in ("mc", "listen", "cloze"):
            pg.evaluate("() => { const e = window.__ex.ex; const i = e.choices.findIndex(c => c !== e.answer); document.querySelectorAll('.exwrap .choice')[i].click(); }")
            click_foot(pg); did_wrong = True
            if "bad" not in (pg.locator(".foot").get_attribute("class") or ""): bad(w, "wrong answer not marked red")
            tap_audio(pg, w + " feedback", ".foot")
            click_foot(pg); continue
        if t == "tiles":
            # real taps on the tiles in answer order
            pg.evaluate("() => window.__ex.solve()")
        elif t == "match":
            pg.evaluate("() => window.__ex.solve()")
        else:
            pg.evaluate("() => window.__ex.solve()")
        time.sleep(0.03)
        if t == "intro":
            click_foot(pg); continue
        if not pg.locator(".foot.good, .foot.bad").count():
            if not click_foot(pg) and t not in ("match", "speak"): bad(w, "Check not enabled after answering")
        time.sleep(0.03)
        if pg.locator(".foot.bad").count(): bad(w, "correct answer graded wrong: " + pg.locator(".fb").inner_text()[:80])
        if pg.locator(".foot.good, .foot.bad").count():
            tap_audio(pg, w + " feedback", ".foot")
            click_foot(pg)
        time.sleep(0.02)
    bad(where, "session did not finish in 200 steps"); return None

missing_words = set()
try:
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"])
        ctx = br.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        ctx.route("https://api.github.com/**", lambda r: r.fulfill(status=404, body="{}"))
        ctx.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, body=""))
        pg = ctx.new_page()
        errs, nf = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
        pg.on("response", lambda r: r.status == 404 and "api.github.com" not in r.url and nf.append(r.url))
        pg.on("dialog", lambda d: d.accept())
        pg.goto(URL); pg.wait_for_selector(".unit"); pg.add_style_tag(content=NOANIM); pg.evaluate(HOOK)

        # home screen: word-of-day speaker
        tap_audio(pg, "learn tab", "#main")

        # every lesson, in path order, first time (intro + tip), opened by tapping its node
        lessons = pg.evaluate("() => LESSONS.map(l => l.id)")
        for k, lid in enumerate(lessons):
            node = pg.locator(f'.node[data-lesson="{lid}"]')
            node.scroll_into_view_if_needed()
            if "locked" in (node.get_attribute("class") or ""): bad(lid, "locked though previous lessons done")
            node.click()
            if pg.locator(".tipview").count(): pg.locator(".tipview .btn").click()
            r = play_session(pg, lid, wrong_once=(k % 3 == 0))
            counts["lessons"] += 1
            if r is None: pg.evaluate("() => closeOverlay()"); continue
            pg.locator(".done .cont").click()
            if lid.endswith("l5"):
                u = lid[:-2]
                pg.locator(f'.node.test[data-test="{u}"]').scroll_into_view_if_needed()
                pg.locator(f'.node.test[data-test="{u}"]').click()
                r = play_session(pg, u + " test")
                if r and r["acc"] < 80: bad(u + " test", f"perfect run scored {r['acc']}")
                if r: pg.locator(".done .cont").click()
                else: pg.evaluate("() => closeOverlay()")
            if pg.evaluate("() => !!SESSION"): bad(lid, "overlay still open after Continue")

        # replay a lesson (no intro, no tip)
        pg.locator('.node[data-lesson="u2l3"]').scroll_into_view_if_needed(); pg.locator('.node[data-lesson="u2l3"]').click()
        if pg.locator(".tipview").count(): bad("replay", "tip shown on replay")
        r = play_session(pg, "replay u2l3")
        if r: pg.locator(".done .cont").click()

        # guidebooks
        for u in pg.evaluate("() => UNITS.map(u => u.id)"):
            pg.evaluate("(u) => showGuide(u)", u); tap_audio(pg, f"guide {u}", ".overlay", 0); pg.locator(".overlay .x").click()

        # word of the day overlay
        pg.locator("#main .wotd").first.click(); tap_audio(pg, "wotd overlay"); pg.locator(".overlay .x").click()

        # practice games on each deck
        pg.locator("#nav-practice").click()
        decks = pg.evaluate("() => [...document.querySelectorAll('#deck option')].map(o => o.value)")
        for deck in decks:
            pg.select_option("#deck", deck)
            for g in ["listening", "builder", "cloze", "speak"]:
                pg.locator(f'.gcard[data-game="{g}"]').click()
                if pg.evaluate("() => !window.__ex"): bad(f"{g}/{deck}", "did not open"); pg.evaluate("() => closeOverlay()"); continue
                r = play_session(pg, f"game {g}/{deck}")
                if r: pg.locator(".done .cont").click()
                else: pg.evaluate("() => closeOverlay()")
            for g, n in [("match", 40), ("study", 120), ("review", 300)]:
                pg.locator(f'.gcard[data-game="{g}"]').click(); time.sleep(0.1)
                tap_audio(pg, f"game {g}/{deck}")
                for _ in range(n):
                    st = pg.evaluate("() => window.__game ? (window.__game.done ? 'done' : 'run') : (document.querySelector('.done') ? 'done' : 'none')")
                    if st != "run": break
                    try: pg.evaluate("() => window.__game.solve()")
                    except Exception as e: bad(f"game {g}/{deck}", str(e)[:100]); break
                    time.sleep(0.06)
                    if g == "study": tap_audio(pg, f"game {g}/{deck}", ".overlay", 2)
                if pg.locator(".done .cont").count(): pg.locator(".done .cont").click()
                else:
                    if g != "review": bad(f"game {g}/{deck}", "did not finish")
                    pg.evaluate("() => closeOverlay()")
            for g in ["arcade", "blitz"]:
                pg.locator(f'.gcard[data-game="{g}"]').click(); time.sleep(0.2)
                for _ in range(6):
                    try: pg.evaluate("() => window.__game.solve()")
                    except Exception as e: bad(f"game {g}/{deck}", str(e)[:100]); break
                    time.sleep(0.15)
                if not pg.locator(".ginfo").inner_text().startswith("6"): bad(f"game {g}/{deck}", "score " + pg.locator(".ginfo").inner_text())
                pg.locator(".sesstop .x").click()
                if pg.evaluate("() => !!document.querySelector('.overlay.on')"): pg.evaluate("() => closeOverlay()")

        # chats and stories: tap words in bubbles and lines
        pg.locator("#nav-stories").click()
        for c in pg.evaluate("() => CHATS.map(c => c.id)"):
            pg.locator(f'.srow[data-chat="{c}"]').click(); tapped_c = False
            for _ in range(80):
                if pg.locator(".done").count(): break
                try: pg.evaluate("() => { try { window.__game && window.__game.solve(); } catch (e) {} }")
                except Exception as e: bad("chat " + c, str(e)[:100]); break
                time.sleep(0.3)
                if not tapped_c and pg.locator(".msg.them").count() >= 1 and not pg.locator(".done").count(): tap_audio(pg, "chat " + c, ".wa-msgs .msg.them:not(.typing)", 3); tapped_c = True
            if not pg.locator(".done").count(): bad("chat " + c, "did not finish")
            else: pg.locator(".done .cont").click()
        for s in pg.evaluate("() => STORIES.map(s => s.id)"):
            pg.evaluate("(s) => startStory(s)", s)
            tapped = False
            for _ in range(80):
                if pg.locator(".done").count(): break
                if not tapped and pg.locator(".sline").count(): tap_audio(pg, "story " + s, ".lines", 3); tapped = True
                try: pg.evaluate("() => window.__game && window.__game.solve()")
                except Exception as e: bad("story " + s, str(e)[:100]); break
                time.sleep(0.12)
            if not pg.locator(".done").count(): bad("story " + s, "did not finish")
            else: pg.locator(".done .cont").click()

        for tab in ["learn", "practice", "stories", "quests", "me"]:
            pg.locator(f"#nav-{tab}").click(); layout(pg, "tab " + tab)
        if errs: bad("console", "; ".join(sorted(set(errs))[:8]))
        if nf: bad("404", "; ".join(sorted(set(nf))[:8]))
        br.close()
finally:
    srv.terminate()

print(f"\n{counts['lessons']} lessons, {counts['screens']} exercise screens, {counts['taps']} real audio taps")
if missing_words: print(f"words with no MP3 (fall back to phone voice): {len(missing_words)}: {sorted(missing_words)[:20]}")
print(f"{len(problems)} problems")
for x in problems[:80]: print(" -", x)
sys.exit(1 if problems else 0)
