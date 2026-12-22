import asyncio, threading, functools, os, sys, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "/workspace/tmp/nycheck"
os.makedirs(OUT, exist_ok=True)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Handler, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", 8787), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def main():
    srv = serve()
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 1920, "height": 900})
        pg = await ctx.new_page()
        errs, reqfail = [], []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("requestfailed", lambda r: reqfail.append(r.url + " " + str(r.failure)))
        await pg.goto("http://127.0.0.1:8787/", wait_until="load")
        await pg.wait_for_timeout(3200)
        await pg.screenshot(path=OUT + "/edit3_1920x900.png")
        info = await pg.evaluate("""() => ({
            sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
            iw: innerWidth, ih: innerHeight,
            stage: (()=>{const r=document.querySelector('#stage').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})(),
            editor: (()=>{const r=document.querySelector('.editor').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})(),
            share: (()=>{const r=document.querySelector('.share-bar').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})(),
            foot: (()=>{const r=document.querySelector('.foot').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})(),
            base: (()=>{const r=document.querySelector('#cardBase').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})(),
            text: (()=>{const r=document.querySelector('#cardText').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})(),
            decos: document.querySelectorAll('.deco').length,
            thumbs: [...document.querySelectorAll('.preset img')].filter(i=>i.src.startsWith('data:image/png')).length,
            state: window.NYApp && window.NYApp.getState()
        })""")
        print(json.dumps(info, ensure_ascii=False, indent=1)[:2500])
        print("ERRS", errs)
        print("REQFAIL", reqfail)
        await br.close()
    srv.shutdown()

asyncio.run(main())
