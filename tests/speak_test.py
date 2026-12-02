"""Speaking exercise stress test with a fake SpeechRecognition: start over, double taps, fail then retry,
quit while listening, Play again while listening. Run: python tests/speak_test.py"""
import os, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8825; URL = f"http://127.0.0.1:{PORT}/index.html"
FAKE = """
window.__recs = [];
class FakeSR { constructor() { this.active = false; window.__recs.push(this); }
  start() { if (window.__recs.some(r => r !== this && r.active)) throw new DOMException('already started', 'InvalidStateError'); this.active = true; }
  abort() { if (!this.active) return; this.active = false; setTimeout(() => { this.onerror && this.onerror({ error: 'aborted' }); this.onend && this.onend(); }, 20); }
  stop() { this.abort(); }
  say(t) { if (!this.active) return; this.onresult && this.onresult({ results: [[{ transcript: t }]] }); this.active = false; setTimeout(() => this.onend && this.onend(), 30); }
  fail(err) { if (!this.active) return; this.active = false; this.onerror && this.onerror({ error: err }); setTimeout(() => this.onend && this.onend(), 30); }
}
window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
"""
res = []
def ok(n, c, i=""): res.append(c); print(("PASS " if c else "FAIL ") + n + (f"  [{i}]" if i else ""), flush=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(50):
    try: urllib.request.urlopen(URL); break
    except Exception: time.sleep(0.1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--mute-audio"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        ctx.add_init_script(FAKE)
        ctx.route("https://api.github.com/**", lambda r: r.fulfill(status=404, body="{}"))
        ctx.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, body=""))
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.goto(URL); pg.wait_for_selector(".unit"); pg.add_style_tag(content="*, *::before, *::after { animation: none !important; transition: none !important; }")
        last = lambda: "window.__recs[window.__recs.length - 1]"
        def open_game():
            pg.evaluate("() => startSpeak('learned')"); pg.wait_for_selector(".mic")
        def target(): return pg.evaluate("() => window.__ex.ex.card.es")
        open_game()
        mic = pg.locator(".mic")
        # fail then retry
        mic.click(); ok("listening shown", "Listening" in mic.inner_text())
        pg.evaluate(f"() => {last()}.say('xyz nada')"); time.sleep(0.1)
        ok("wrong attempt asks to retry", "try again" in pg.locator(".heard").inner_text().lower())
        ok("mic back to idle after wrong attempt", "Tap and speak" in mic.inner_text())
        mic.click(); pg.evaluate(f"() => {last()}.fail('no-speech')"); time.sleep(0.1)
        ok("no-speech handled", "try again" in pg.locator(".heard").inner_text().lower() and "Tap and speak" in mic.inner_text())
        # start over: tap while listening cancels, tap again restarts
        mic.click(); mic.click(); time.sleep(0.1)
        ok("tap while listening cancels", "Tap and speak" in mic.inner_text())
        mic.click(); ok("restart after cancel listens", "Listening" in mic.inner_text())
        # rapid taps
        for _ in range(5): mic.click()
        time.sleep(0.15)
        act = pg.evaluate("() => window.__recs.filter(r => r.active).length")
        ok("rapid taps leave at most one recognizer", act <= 1, str(act))
        if "Tap and speak" in mic.inner_text(): mic.click()
        t = target(); pg.evaluate(f"(t) => {last()}.say(t)", t); time.sleep(0.15)
        ok("correct answer after restarts passes", pg.locator(".foot.good").count() == 1)
        pg.locator(".foot .check").click(); time.sleep(0.1)
        # quit while listening, then reopen
        pg.locator(".mic").click(); pg.locator(".sesstop .x").click(); time.sleep(0.1)
        ok("quit while listening closes cleanly", pg.evaluate("() => !SESSION && !MIC"))
        pg.evaluate(f"() => {last()}.say('hola')"); time.sleep(0.1)
        open_game(); pg.locator(".mic").click()
        ok("reopen after quit can listen", "Listening" in pg.locator(".mic").inner_text())
        # play the whole game with retries, then Play again while nothing hangs
        for k in range(12):
            if pg.locator(".done").count(): break
            if pg.locator(".foot.good").count(): pg.locator(".foot .check").click(); time.sleep(0.05); continue
            if "Tap and speak" in pg.locator(".mic").inner_text(): pg.locator(".mic").click()
            pg.evaluate(f"(t) => {last()}.say(t)", target()); time.sleep(0.1)
        ok("whole speaking game completes", pg.locator(".done").count() == 1)
        pg.locator(".done .retry").click(); pg.wait_for_selector(".mic")
        pg.locator(".mic").click(); pg.evaluate(f"(t) => {last()}.say(t)", target()); time.sleep(0.15)
        ok("Play again works", pg.locator(".foot.good").count() == 1)
        # lesson speak exercise: skip, then back to path
        pg.locator(".foot .check").click(); pg.locator(".sesstop .x").click()
        ok("no JS errors", not errs, "; ".join(errs[:5]))
        b.close()
finally:
    srv.terminate()
print(f"{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)
