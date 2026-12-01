"""Headless end-to-end tests for Alecia. Run: python tests/run_tests.py
Serves the app on a local port, drives it in Chromium at phone size, mocks the GitHub API."""
import base64, json, os, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8823
URL = f"http://127.0.0.1:{PORT}/index.html"
results = []
NOANIM = "*, *::before, *::after { animation: none !important; transition: none !important; }"

def ok(name, cond, info=""):
    results.append((name, bool(cond), info))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info else ""), flush=True)

PLAY = """async () => { const sleep = (t) => new Promise(r => setTimeout(r, t));
  for (let k = 0; k < 120; k++) {
    const e = window.__ex; if (!e) return 'noex'; if (e.done) return e.result;
    e.solve(); await sleep(40);
    let b = document.querySelector('.foot .check');
    if (b && b.offsetParent && !b.disabled) { b.click(); await sleep(40); }
    b = document.querySelector('.foot .check');
    if (b && b.offsetParent && !b.disabled && b.textContent === 'Continue') { b.click(); await sleep(40); }
  } return 'timeout'; }"""
GAMEPLAY = """async (n) => { const sleep = (t) => new Promise(r => setTimeout(r, t));
  for (let k = 0; k < n; k++) { const g = window.__game; if (!g) { await sleep(100); continue; } if (g.done) return 'done'; try { g.solve(); } catch (e) {} await sleep(120); }
  return window.__game && window.__game.done ? 'done' : 'running'; }"""

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(50):
    try: urllib.request.urlopen(URL); break
    except Exception: time.sleep(0.1)

gh = {"files": {}, "puts": []}
def gh_route(route):
    req = route.request
    path = req.url.split("/contents/")[1].split("?")[0]
    if req.method == "GET":
        if path in gh["files"]:
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"sha": "abc", "content": base64.b64encode(gh["files"][path].encode()).decode()}))
        else:
            route.fulfill(status=404, body="{}")
    elif req.method == "PUT":
        body = json.loads(req.post_data)
        gh["files"][path] = base64.b64decode(body["content"]).decode("utf-8")
        gh["puts"].append(path)
        route.fulfill(status=201, content_type="application/json", body="{}")

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--mute-audio"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        ctx.route("https://api.github.com/**", gh_route)
        ctx.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, body=""))
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
        pg.on("dialog", lambda d: d.accept())
        notfound = []
        pg.on("response", lambda r: r.status == 404 and notfound.append(r.url))
        pg.goto(URL); pg.wait_for_selector(".unit"); pg.add_style_tag(content=NOANIM)

        # --- structure ---
        ok("10 units on path", pg.locator(".unit").count() == 10)
        ok("50 lesson nodes + 10 tests", pg.locator(".node[data-lesson]").count() == 50 and pg.locator(".node.test").count() == 10)
        ok("only first lesson open", pg.locator(".node[data-lesson]:not(.locked)").count() == 1)
        ok("word of the day card", pg.locator(".wotd").count() == 1)
        ok("no horizontal overflow (learn)", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))

        # --- answer checker ---
        chk = pg.evaluate("""() => [
          checkAnswer('como estas', '¿cómo estás?').ok, checkAnswer('como estas', '¿cómo estás?').exact,
          checkAnswer('¿Cómo estás?', '¿cómo estás?').exact, checkAnswer('cansada', 'cansado / cansada').ok,
          checkAnswer('gracais', 'gracias').ok, checkAnswer('perro', 'gato').ok, checkAnswer("im tired", "I'm tired").ok,
          checkAnswer('buenos noches', 'buenas noches').ok ]""")
        ok("forgiving checker: accents, alternates, typos", chk == [True, False, True, True, True, False, True, True], str(chk))

        # --- first lesson ---
        pg.click('.node[data-lesson="u1l1"]')
        pg.wait_for_selector(".tipview"); ok("lesson tip shown first time", True)
        pg.click(".tipview .btn")
        types = pg.evaluate("() => SESSION && null") or None
        r = pg.evaluate(PLAY)
        ok("lesson u1l1 completes", isinstance(r, dict) and r.get("acc") == 100, str(r))
        st = pg.evaluate("() => ({done: !!S.done.u1l1, xp: S.xp, srs: Object.keys(S.srs).length, coins: S.coins, streak: S.streak.count})")
        ok("lesson saves progress, XP, flashcards, streak", st["done"] and st["xp"] >= 20 and st["srs"] == 15 and st["streak"] == 1, str(st))
        pg.click(".done .cont")
        ok("next lesson unlocked", pg.locator('.node[data-lesson="u1l2"]:not(.locked)').count() == 1)

        # --- every exercise type renders across a lesson ---
        seen = pg.evaluate("""() => { const l = lessonById('u1l2'); return [...new Set(buildLesson(l, true).map(e => e.type))].sort(); }""")
        ok("lesson mixes all exercise types", seen == sorted(["intro", "mc", "listen", "type", "tiles", "cloze", "speak", "match"]), str(seen))

        # --- wrong answer gets re-queued ---
        pg.click('.node[data-lesson="u1l2"]'); pg.click(".tipview .btn")
        pg.evaluate("""async () => { const sleep = t => new Promise(r => setTimeout(r, t));
          let e = window.__ex; if (e.ex.type === 'intro') { document.querySelector('.foot .check').click(); await sleep(50); }
          for (let k = 0; k < 30; k++) { e = window.__ex; if (['mc','listen','cloze'].includes(e.ex.type)) break; e.solve(); await sleep(30); let b = document.querySelector('.foot .check'); if (b.offsetParent && !b.disabled) { b.click(); await sleep(30); } b = document.querySelector('.foot .check'); if (b.offsetParent && !b.disabled && b.textContent==='Continue') { b.click(); await sleep(30);} } }""")
        before = pg.evaluate("() => SESSION.opts.exs.length")
        wrong = pg.evaluate("""() => { const e = window.__ex.ex; const i = e.choices.findIndex(c => c !== e.answer); document.querySelectorAll('.choice')[i].click(); document.querySelector('.foot .check').click(); return document.querySelector('.foot').className; }""")
        ok("wrong answer shows red feedback", "bad" in wrong, wrong)
        r = pg.evaluate(PLAY)
        ok("lesson with a mistake still completes, accuracy < 100", isinstance(r, dict) and r["acc"] < 100 and r["mistakes"] >= 1, str(r))
        pg.click(".done .cont")

        # --- finish unit 1 and pass unit test ---
        for lid in ["u1l3", "u1l4", "u1l5"]:
            pg.click(f'.node[data-lesson="{lid}"]'); pg.click(".tipview .btn"); pg.evaluate(PLAY); pg.click(".done .cont")
        ok("unit 2 unlocked after unit 1", pg.evaluate("() => unitUnlocked(UNITS[1])"))
        pg.click('.node.test[data-test="u1"]')
        r = pg.evaluate(PLAY)
        ok("unit test passes with crown", isinstance(r, dict) and pg.evaluate("() => S.tests.u1 >= 80"), str(r))
        pg.click(".done .cont")

        # --- test out of unit 3 ---
        pg.evaluate("() => startTest('u3', true)")
        pg.evaluate(PLAY); pg.click(".done .cont")
        ok("test-out unlocks units 2-3 and opens unit 4", pg.evaluate("() => UNITS[1].lessons.every(l => S.done[l.id]) && unitDone(UNITS[2]) && unitUnlocked(UNITS[3])"))

        # --- practice games ---
        pg.click("#nav-practice"); pg.wait_for_selector(".gcard")
        ok("9 practice games listed", pg.locator(".gcard").count() == 9)
        ok("no horizontal overflow (practice)", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        for g in ["listening", "builder", "cloze", "speak"]:
            pg.click(f'.gcard[data-game="{g}"]'); r = pg.evaluate(PLAY)
            ok(f"game {g} completes", isinstance(r, dict), str(r)); pg.click(".done .cont")
        for g, n in [("match", 40), ("study", 120), ("review", 400)]:
            pg.click(f'.gcard[data-game="{g}"]'); r = pg.evaluate(GAMEPLAY, n)
            ok(f"game {g} completes", r == "done", r); pg.click(".done .cont")
        for g in ["arcade", "blitz"]:
            pg.click(f'.gcard[data-game="{g}"]'); pg.evaluate(GAMEPLAY, 8)
            score = pg.evaluate("() => document.querySelector('.ginfo').textContent")
            ok(f"game {g} scores", score.startswith("8"), score); pg.click(".sesstop .x")
        pg.select_option("#deck", "slang")
        pg.click('.gcard[data-game="study"]'); r = pg.evaluate(GAMEPLAY, 60)
        ok("slang study counts slang", pg.evaluate("() => S.stats.slang") >= 20); pg.click(".done .cont")
        pg.click('.gcard[data-game="cloze"]'); r = pg.evaluate(PLAY)
        ok("slang fill-in-the-blank works", isinstance(r, dict), str(r)); pg.click(".done .cont")

        # --- chats & stories ---
        pg.click("#nav-stories"); pg.wait_for_selector(".srow")
        pg.click('.srow[data-chat="c1"]'); r = pg.evaluate(GAMEPLAY, 120)
        ok("chat c1 completes", r == "done", r); pg.click(".done .cont")
        pg.evaluate("() => startStory('s1')"); r = pg.evaluate(GAMEPLAY, 80)
        ok("story s1 completes", r == "done" and pg.evaluate("() => !!S.stats.stories.s1"), r); pg.click(".done .cont")

        # --- quests, badges, shop ---
        pg.click("#nav-quests")
        ok("3 daily + 5 weekly quests", pg.locator(".quest").count() == 8)
        ready = pg.locator(".chest.ready").count()
        if ready:
            c0 = pg.evaluate("() => S.coins"); pg.locator(".chest.ready").first.click()
            ok("claiming a chest pays coins", pg.evaluate("() => S.coins") > c0)
        ok("badges earned", pg.evaluate("() => Object.keys(S.badges).length") >= 3, str(pg.evaluate("() => Object.keys(S.badges)")))
        pg.click("#nav-me")
        ok("no horizontal overflow (me)", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        f0 = pg.evaluate("() => { S.coins = 1000; S.streak.freezes = 0; renderAll(); return S.streak.freezes; }")
        pg.click('.sitem[data-buy="freeze"]')
        ok("buy streak freeze", pg.evaluate("() => S.streak.freezes") == f0 + 1)
        pg.click('.sitem[data-buy="theme:noche"]')
        ok("buy + apply theme", pg.evaluate("() => document.documentElement.dataset.theme") == "noche")
        pg.screenshot(path=os.path.join(ROOT, "tests", "shot-me-noche.png"), full_page=False)
        pg.evaluate("() => { S.shop.theme = 'default'; renderAll(); }")

        # --- streak logic ---
        s = pg.evaluate("""() => { const t = dayKey();
          S.streak = { count: 5, last: addDays(t, -3), best: 5, freezes: 2, frozen: [], lost: 0, lostOn: null }; checkStreak(); const a = { ...S.streak };
          S.streak = { count: 5, last: addDays(t, -3), best: 5, freezes: 0, frozen: [], lost: 0, lostOn: null }; checkStreak(); const b = { ...S.streak };
          S.streak = { count: 5, last: addDays(t, -1), best: 5, freezes: 0, frozen: [], lost: 0, lostOn: null }; bumpStreak(); const c = { ...S.streak };
          return [a.count, a.freezes, b.count, b.lost, c.count]; }""")
        ok("streak: freezes cover missed days, breaks without, bumps next day", s == [5, 0, 0, 5, 6], str(s))

        # --- SRS ---
        v = pg.evaluate("""() => { S.srs['x'] = { en: 'y', due: dayKey(), ivl: 0, ease: 2.5, reps: 0 }; srsGrade('x', 2); const a = S.srs.x.ivl; srsGrade('x', 2); const b = S.srs.x.ivl; srsGrade('x', 0); const c = S.srs.x.due === dayKey(); delete S.srs.x; return [a, b, c]; }""")
        ok("SRS intervals 1d, 6d, reset on again", v == [1, 6, True], str(v))

        # --- GitHub sync (mocked) ---
        pg.evaluate("() => { localStorage.setItem('alecia.token', 'test-token'); }")
        pg.evaluate("() => pushProgress()")
        saved = json.loads(gh["files"].get("data/progress.json", "{}"))
        ok("progress pushed to GitHub contents API", saved.get("xp") == pg.evaluate("() => S.xp") and "done" in saved)
        remote = dict(saved); remote["xp"] = 99999; remote["updated"] = "2099-01-01T00:00:00.000Z"
        gh["files"]["data/progress.json"] = json.dumps(remote)
        changed = pg.evaluate("() => pullProgress()")
        ok("newer remote progress is pulled", changed and pg.evaluate("() => S.xp") == 99999)

        # --- reload keeps progress ---
        pg.reload(); pg.wait_for_selector(".unit"); pg.add_style_tag(content=NOANIM)
        ok("progress survives reload", pg.evaluate("() => !!S.done.u1l1"))

        # --- audio coverage ---
        jobs = json.load(open(os.path.join(ROOT, "tools", "audio_jobs.json"), encoding="utf-8"))
        missing = [j["text"] for j in jobs if not os.path.exists(os.path.join(ROOT, "audio", j["hash"] + ".mp3"))]
        ok("audio file for every spoken string", not missing, f"{len(missing)} missing, e.g. {missing[:3]}")
        h = pg.evaluate("() => fnv(speechText('cansado / cansada'))")
        ok("JS hash matches build hash", any(j["hash"] == h for j in jobs))

        # --- screenshots ---
        for tab in ["learn", "practice", "stories", "quests", "me"]:
            pg.click(f"#nav-{tab}"); pg.screenshot(path=os.path.join(ROOT, "tests", f"shot-{tab}.png"))
        pg.evaluate("() => startLesson('u4l2')"); pg.click(".tipview .btn"); time.sleep(0.3)
        pg.screenshot(path=os.path.join(ROOT, "tests", "shot-lesson.png"))
        pg.evaluate("() => closeOverlay()")
        pg.evaluate("() => startChat('c2')"); time.sleep(2.5)
        pg.screenshot(path=os.path.join(ROOT, "tests", "shot-chat.png"))

        ok("no JS errors", not errs, "; ".join(errs[:5]))
        bad404 = [u for u in notfound if "api.github.com" not in u]  # GitHub 404s are the mocked 'no file yet' case
        ok("no missing files (audio, assets)", not bad404, "; ".join(bad404[:5]))
        b.close()
finally:
    srv.terminate()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
