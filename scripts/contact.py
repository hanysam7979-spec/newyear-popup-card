import asyncio, threading, functools, os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "/workspace/tmp/nycheck/contact"
os.makedirs(OUT, exist_ok=True)


class H(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


async def main():
    srv = ThreadingHTTPServer(("127.0.0.1", 8788), functools.partial(H, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 1920, "height": 1080})
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8788/", wait_until="load")
        await pg.wait_for_timeout(3200)
        ids = await pg.evaluate("() => window.PRESETS.map(p=>p.id)")
        await pg.click('.tab[data-tab="design"]')
        files = []
        for pid in ids:
            await pg.click(f'.preset[data-id="{pid}"]')
            await pg.wait_for_timeout(650)
            fp = os.path.join(OUT, f"{pid}.png")
            await pg.locator("#stage").screenshot(path=fp)
            files.append((pid, fp))
        # receiver closed check
        await pg.click('.preset[data-id="sunrise"]')
        await pg.click("#btnReceiver")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=OUT + "/receiver_closed_fixed.png")
        await ctx.close()
        await br.close()
    srv.shutdown()
    # contact sheet 4x4
    tw, th = 480, 230
    sheet = Image.new("RGB", (tw * 4, th * 4), (250, 247, 242))
    for i, (pid, fp) in enumerate(files):
        im = Image.open(fp).convert("RGB").resize((tw, th))
        sheet.paste(im, ((i % 4) * tw, (i // 4) * th))
    sheet.save(OUT + "/sheet.png")
    print("done", len(files), "errs", errs)


asyncio.run(main())
