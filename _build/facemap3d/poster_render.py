"""Render both busts through the real viewer (still mode) and save PNG posters + spot positions."""
import base64, json, os, sys
from playwright.sync_api import sync_playwright

here = os.path.dirname(os.path.abspath(__file__))
out = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if "--sw" in sys.argv else [])
    for sex in ("her", "him"):
        pg = b.new_page(viewport={"width": 380, "height": 475}, device_scale_factor=2)
        logs = []
        pg.on("console", lambda m: logs.append(m.text)); pg.on("pageerror", lambda e: logs.append("ERR " + str(e)))
        pg.goto("http://127.0.0.1:8082/poster.html", wait_until="networkidle")
        r = pg.evaluate(f"render('{sex}')")
        open(os.path.join(here, f"{sex}.png"), "wb").write(base64.b64decode(r["png"].split(",")[1]))
        out[sex] = r["spots"]
        if logs: print(sex, "console:", logs[:5])
        pg.close()
    b.close()
print(json.dumps(out))
