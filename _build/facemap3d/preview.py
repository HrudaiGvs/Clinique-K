import sys, os
from playwright.sync_api import sync_playwright
sex, out = sys.argv[1], sys.argv[2]
poses = [[0.32, 0.16], [0, 0], [-0.45, 0], [1.4, 0.05], [3.14, 0.1]]
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge"); pg = b.new_page(viewport={"width": 380 * 5, "height": 475})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://127.0.0.1:8082/preview.html", wait_until="networkidle")
    pg.evaluate(f"preview('{sex}', {poses})"); pg.wait_for_timeout(300)
    pg.screenshot(path=out); print("errors", errs)
    b.close()
