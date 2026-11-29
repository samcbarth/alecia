"""Render the turpial mascot (from js/ui.js) to PNG app icons. Run: python tools/make_icons.py"""
import os, re
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, "js", "ui.js"), encoding="utf-8").read()
fn = re.search(r"function turpial\(.*?\n}\n", src, re.S).group(0)

def page_html(size, pad, maskable):
    bg = "#ffd23f"
    radius = "0" if maskable else "22%"
    return f"""<html><body style="margin:0;background:transparent">
<div id="i" style="width:{size}px;height:{size}px;background:{bg};border-radius:{radius};display:grid;place-items:center;overflow:hidden"></div>
<script>{fn}; document.getElementById('i').innerHTML = turpial({int(size * (1 - pad))}, 'happy');</script></body></html>"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, size, pad, mask in [("icon-192.png", 192, 0.12, False), ("icon-512.png", 512, 0.12, False), ("icon-maskable-512.png", 512, 0.3, True)]:
        pg = b.new_page(viewport={"width": size, "height": size})
        pg.set_content(page_html(size, pad, mask))
        pg.locator("#i").screenshot(path=os.path.join(ROOT, name), omit_background=True)
        print("wrote", name)
    b.close()
