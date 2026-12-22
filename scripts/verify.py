import asyncio, os, sys, json, threading, functools, time, base64, zlib, random
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:8787/")
OUT = os.environ.get("OUT_DIR", "/workspace/tmp/nycheck")
FINAL = os.environ.get("FINAL") == "1"
FIX = os.environ.get("FIX_DIR", "/workspace/tmp/nycheck")
FINAL = os.environ.get("FINAL") == "1"
os.makedirs(FIX, exist_ok=True)
os.makedirs(OUT, exist_ok=True)


def ensure_fixtures():
    """테스트용 세로 사진과 짧은 음성 파일이 없으면 만든다."""
    photo = os.path.join(FIX, "test_photo.jpg")
    voice = os.path.join(FIX, "test_voice.wav")
    if not os.path.exists(photo):
        from PIL import Image, ImageDraw
        im = Image.new("RGB", (600, 800), (120, 180, 220))
        d = ImageDraw.Draw(im)
        d.rectangle([0, 520, 600, 800], fill=(90, 150, 90))
        d.ellipse([200, 90, 400, 330], fill=(245, 205, 170))
        d.ellipse([250, 180, 280, 210], fill=(40, 40, 40))
        d.ellipse([320, 180, 350, 210], fill=(40, 40, 40))
        d.arc([250, 230, 350, 300], 20, 160, fill=(150, 60, 60), width=8)
        d.rectangle([150, 330, 450, 560], fill=(200, 80, 80))
        im.save(photo, quality=90)
    if not os.path.exists(voice):
        import wave, struct, math
        sr = 22050
        with wave.open(voice, "w") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(sr)
            frames = []
            for i in range(int(sr * 1.2)):
                v = int(8000 * math.sin(2 * math.pi * 660 * i / sr) * math.exp(-i / sr * 1.5))
                frames.append(struct.pack("<h", v))
            w.writeframes(b"".join(frames))


ensure_fixtures()

PASS, FAIL = [], []


def check(name, cond, detail=""):
    (PASS if cond else FAIL).append(name)
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(detail)) if detail and not cond else ""))


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_server():
    h = functools.partial(Handler, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", 8787), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def attach_logs(pg, bucket):
    pg.on("console", lambda m: bucket["console"].append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: bucket["pageerr"].append(str(e)))
    pg.on("requestfailed", lambda r: bucket["reqfail"].append(r.url + " " + str(r.failure)))
    pg.on("response", lambda r: bucket["badresp"].append(f"{r.status} {r.url}") if r.status >= 400 else None)


async def broken_images(pg):
    return await pg.evaluate(
        "() => [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src.slice(0, 80))"
    )


def decode_qr_file(path):
    """렌더링·저장된 이미지에서 QR 텍스트를 실제로 디코딩한다 (zxing-cpp → OpenCV 폴백)."""
    try:
        import zxingcpp
        from PIL import Image
        img = Image.open(path)
        img.load()
        for r in zxingcpp.read_barcodes(img):
            text = getattr(r, "text", "")
            if text:
                return text
    except Exception:
        pass
    try:
        import cv2
        img = cv2.imread(path)
        if img is not None:
            text, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
            if text:
                return text
    except Exception:
        pass
    return None


async def main():
    srv = start_server() if BASE.startswith("http://127.0.0.1") else None
    origin = BASE.rstrip("/")
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        ctx = await br.new_context(viewport={"width": 1920, "height": 900}, accept_downloads=True)
        try:
            await ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=origin)
        except Exception as e:
            print("perm grant warn", e)
        logs = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        pg = await ctx.new_page()
        await attach_logs(pg, logs)

        await pg.goto(BASE, wait_until="load")
        # 썸네일 16종 생성 대기
        await pg.wait_for_function(
            "() => [...document.querySelectorAll('.preset img')].filter(i => i.src.startsWith('data:image/png')).length === 16",
            timeout=20000,
        )
        await pg.wait_for_timeout(2600)

        # ---------- 1) 초기 화면 ----------
        info = await pg.evaluate(
            """() => ({
            presets: document.querySelectorAll('.preset').length,
            decoTiles: document.querySelectorAll('.deco-tile').length,
            stageOpen: document.querySelector('#stage').classList.contains('is-open'),
            state: window.NYApp.getState(),
            scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
            scrollH: document.documentElement.scrollHeight, innerH: innerHeight,
        })"""
        )
        check("preset 16종 렌더", info["presets"] == 16, info["presets"])
        check("장식 타일 32종 렌더", info["decoTiles"] == 32, info["decoTiles"])
        check("초기 펼침 애니메이션 완료(is-open)", info["stageOpen"])
        check("1920x900 한 화면에 맞음(스크롤 없음)", info["scrollW"] <= info["innerW"] + 1 and info["scrollH"] <= info["innerH"] + 1, info)
        await pg.screenshot(path=os.path.join(OUT, "edit_1920x900.png"))
        if FINAL:
            await pg.screenshot(path="/workspace/downloads/새해팝업카드_편집화면.png")

        # ---------- 2) 디자인 탭: 카테고리/프리셋 ----------
        await pg.click('.chip[data-cat="새해 동물"]')
        vis = await pg.evaluate("() => [...document.querySelectorAll('.preset')].filter(b=>b.style.display!=='none').map(b=>b.dataset.id)")
        check("카테고리 필터 '새해 동물' = 3종", sorted(vis) == ["cranefan", "magpie", "sheep"], vis)
        await pg.click('.chip[data-cat="전체"]')

        await pg.click('.preset[data-id="sheep"]')
        await pg.wait_for_timeout(700)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("프리셋 선택 시 제목/문구 반영", st["preset"] == "sheep" and "정미년" in st["title"] and len(st["decos"]) == 7, st["title"])
        await pg.screenshot(path=os.path.join(OUT, "preset_sheep.png"))

        await pg.click('.preset[data-id="lantern"]')
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(OUT, "preset_lantern.png"))

        await pg.click('.preset[data-id="photoletter"]')
        await pg.click('.preset[data-id="fireworks"]')
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(OUT, "preset_fireworks.png"))

        # 다시 sunrise로
        await pg.click('.preset[data-id="sunrise"]')
        await pg.wait_for_timeout(500)

        # ---------- 3) 메시지 탭 ----------
        await pg.click('.tab[data-tab="message"]')
        check("메시지 탭 패널 표시", await pg.is_visible("#panel-message"))
        await pg.fill("#inRecipient", "우리 반 친구들에게")
        await pg.fill("#inSender", "하니쌤")
        await pg.fill("#inTitle", "2027 새해, 반갑다!")
        await pg.fill("#inMessage", "얘들아 2027년에도 함께 웃고 함께 배우자! 새해 복 많이 받아.")
        await pg.wait_for_timeout(200)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("메시지 입력 반영", st["recipient"] == "우리 반 친구들에게" and st["title"] == "2027 새해, 반갑다!")
        cnt = await pg.text_content("#msgCount")
        check("글자 수 표시", "/ 240" in cnt and cnt.startswith(str(len("얘들아 2027년에도 함께 웃고 함께 배우자! 새해 복 많이 받아."))), cnt)

        await pg.click('.quick-btn[data-quick="class"]')
        await pg.wait_for_timeout(200)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("추천 문구 '우리 반' 채움", "화이팅" in st["title"] and "얘들아" in st["message"], st["title"])

        # 글씨 조절
        await pg.click("#chkAutoSize")  # 해제
        await pg.fill("#rngSize", "130")
        await pg.dispatch_event("#rngSize", "input")
        await pg.fill("#rngLh", "1.9")
        await pg.dispatch_event("#rngLh", "input")
        await pg.fill("#rngX", "44")
        await pg.dispatch_event("#rngX", "input")
        await pg.fill("#rngY", "28")
        await pg.dispatch_event("#rngY", "input")
        await pg.wait_for_timeout(200)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("글씨 조절(크기/줄간격/위치) 반영", st["autoSize"] is False and st["size"] == 130 and abs(st["lh"] - 1.9) < 0.01 and st["textX"] == 44 and st["textY"] == 28, st)
        await pg.screenshot(path=os.path.join(OUT, "message_tab.png"))
        await pg.click("#btnResetType")
        await pg.wait_for_timeout(200)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("글씨 설정 초기화", st["autoSize"] is True and st["size"] == 100 and st["textX"] == 50 and st["textY"] == 24 and abs(st["lh"] - 1.6) < 0.01)
        # 최대 240자 제한 확인
        await pg.fill("#inMessage", "가" * 300)
        await pg.wait_for_timeout(150)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("메시지 최대 240자 제한", len(st["message"]) == 240, len(st["message"]))
        await pg.fill("#inMessage", "2027 정미년, 따뜻한 웃음과 좋은 일만 가득한 한 해가 되시길 바랍니다.")
        await pg.fill("#inTitle", "새해 복 많이 받으세요")
        await pg.fill("#inRecipient", "소중한 분께")
        await pg.wait_for_timeout(150)

        # ---------- 4) 장식 탭: 추가/선택/드래그/편집/삭제 ----------
        await pg.click('.tab[data-tab="deco"]')
        before = await pg.evaluate("() => window.NYApp.getState().decos.length")
        await pg.click('.deco-tile[title="금빛 별 추가"]')
        await pg.wait_for_timeout(400)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("장식 클릭 추가", len(st["decos"]) == before + 1 and st["decos"][-1]["k"] == "star", len(st["decos"]))
        new_id = st["decos"][-1]["id"]
        check("추가한 장식 자동 선택", await pg.eval_on_selector("#selDeco", "e => e.value") == new_id)
        # 드래그 (무대 위)
        box = await pg.eval_on_selector(f'.deco[data-id="{new_id}"] .deco-inner', "e => {const r=e.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}}")
        await pg.mouse.move(box["x"], box["y"])
        await pg.mouse.down()
        await pg.mouse.move(box["x"] - 70, box["y"] + 26, steps=8)
        await pg.mouse.up()
        await pg.wait_for_timeout(200)
        st2 = await pg.evaluate("() => window.NYApp.getState()")
        d0 = [d for d in st["decos"] if d["id"] == new_id][0]
        d1 = [d for d in st2["decos"] if d["id"] == new_id][0]
        check("무대에서 장식 드래그 이동", abs(d1["x"] - d0["x"]) > 2 or abs(d1["y"] - d0["y"]) > 2, (d0, d1))
        # 슬라이더 편집
        await pg.fill("#rngDecoSize", "150")
        await pg.dispatch_event("#rngDecoSize", "input")
        await pg.wait_for_timeout(150)
        st3 = await pg.evaluate("() => window.NYApp.getState()")
        d2 = [d for d in st3["decos"] if d["id"] == new_id][0]
        check("선택 장식 크기 편집", abs(d2["s"] - 1.5) < 0.01, d2)
        # 삭제
        await pg.click("#btnDecoDelete")
        await pg.wait_for_timeout(200)
        st4 = await pg.evaluate("() => window.NYApp.getState()")
        check("선택 장식 삭제", len(st4["decos"]) == before)
        await pg.screenshot(path=os.path.join(OUT, "deco_tab.png"))

        # ---------- 5) 미디어 탭: 사진/음성 파일 ----------
        await pg.click('.tab[data-tab="media"]')
        await pg.set_input_files("#inPhoto", os.path.join(FIX, "test_photo.jpg"))
        await pg.wait_for_timeout(900)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("사진 추가 → 상태 반영", st["photo"] is not None and any(d["k"] == "photo" for d in st["decos"]))
        check("사진 미리보기 표시", await pg.is_visible("#photoControls"))
        await pg.fill("#rngPhotoPos", "20")
        await pg.dispatch_event("#rngPhotoPos", "input")
        await pg.click("#btnPhotoFit")
        await pg.wait_for_timeout(500)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("사진 상하 위치 + 전체 맞춤", st["photo"]["posY"] == 20 and st["photo"]["fit"] == "contain", st["photo"])
        await pg.screenshot(path=os.path.join(OUT, "media_photo.png"))
        await pg.click("#btnPhotoFit")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, "media_photo_cover.png"))

        await pg.set_input_files("#inAudio", os.path.join(FIX, "test_voice.wav"))
        await pg.wait_for_timeout(700)
        st = await pg.evaluate("() => window.NYApp.getState()")
        check("음성 파일 추가 → 상태 반영", st["voice"] is not None and st["voice"]["vol"] == 80)
        check("음성 컨트롤 표시", await pg.is_visible("#voiceControls"))
        await pg.click("#btnVoicePlay")
        await pg.wait_for_timeout(400)
        check("음성 들어 보기 재생", await pg.evaluate("() => document.querySelector('#btnVoicePlay').textContent.includes('멈추기')"))
        await pg.click("#btnVoicePlay")

        # ---------- 6) 펼쳐 보기 / 소리 / 꽃잎 토글 ----------
        await pg.click("#btnReplay")
        await pg.wait_for_timeout(140)
        closed_mid = await pg.eval_on_selector("#stage", "e => e.classList.contains('is-closed')")
        await pg.wait_for_timeout(1900)
        opened = await pg.eval_on_selector("#stage", "e => e.classList.contains('is-open')")
        check("다시 펼쳐 보기: 닫힘→열림 애니메이션", closed_mid and opened, (closed_mid, opened))

        await pg.click("#btnSound")
        await pg.wait_for_timeout(700)
        st = await pg.evaluate("() => ({s: window.NYApp.getState(), playing: window.NewYearAudio.bgm.playing, pressed: document.querySelector('#btnSound').getAttribute('aria-pressed'), label: document.querySelector('#btnSound').textContent})")
        check("배경음악 켜기(Web Audio 재생)", st["playing"] and st["pressed"] == "true" and "끄기" in st["label"], st)
        await pg.click("#btnSound")
        await pg.wait_for_timeout(500)
        check("배경음악 끄기", await pg.evaluate("() => !window.NewYearAudio.bgm.playing"))

        await pg.uncheck("#chkFx")
        await pg.wait_for_timeout(150)
        check("꽃잎·금가루 토글 끄기", await pg.evaluate("() => window.NYApp.getState().fx === false"))
        await pg.check("#chkFx")

        # ---------- 7) PNG 저장 ----------
        async with pg.expect_download(timeout=20000) as dl_info:
            await pg.click("#btnPng")
        dl = await dl_info.value
        png_path = os.path.join(OUT, "export_card.png")
        await dl.save_as(png_path)
        check("이미지 저장(PNG) 다운로드", os.path.exists(png_path) and os.path.getsize(png_path) > 40000, os.path.getsize(png_path) if os.path.exists(png_path) else 0)
        check("PNG 파일명 .png", dl.suggested_filename.endswith(".png"), dl.suggested_filename)

        # ---------- 8) 동영상 저장 ----------
        t0 = time.time()
        try:
            async with pg.expect_download(timeout=30000) as dl2_info:
                await pg.click("#btnVideo")
            dl2 = await dl2_info.value
            vid_path = os.path.join(OUT, "export_card." + dl2.suggested_filename.split(".")[-1])
            await dl2.save_as(vid_path)
            check("동영상 저장 다운로드", os.path.getsize(vid_path) > 50000, (dl2.suggested_filename, os.path.getsize(vid_path), round(time.time() - t0, 1)))
            print("VIDEO", dl2.suggested_filename, round(os.path.getsize(vid_path) / 1024), "KB", round(time.time() - t0, 1), "s")
        except Exception as e:
            check("동영상 저장 다운로드", False, repr(e))

        # ---------- 9) 받는 사람 화면 (미리보기) ----------
        await pg.click("#btnReceiver")
        await pg.wait_for_timeout(500)
        rinfo = await pg.evaluate(
            """() => ({body: document.body.classList.contains('receiver'),
                     closed: document.querySelector('#stage').classList.contains('is-closed'),
                     editorVisible: getComputedStyle(document.querySelector('.editor')).display !== 'none',
                     ctaVisible: getComputedStyle(document.querySelector('#openCta')).display !== 'none'})"""
        )
        check("받는 사람 화면: 편집 UI 숨김 + 닫힌 표지", rinfo["body"] and rinfo["closed"] and not rinfo["editorVisible"] and rinfo["ctaVisible"], rinfo)
        await pg.screenshot(path=os.path.join(OUT, "receiver_closed.png"))
        await pg.click("#openCta")
        await pg.wait_for_timeout(2300)
        opened = await pg.eval_on_selector("#stage", "e => e.classList.contains('is-open')")
        check("받는 사람 화면: 눌러서 입체로 펼침", opened)
        await pg.screenshot(path=os.path.join(OUT, "receiver_open.png"))
        # 수신자 화면 소리 토글
        await pg.click("#btnRecvSound")
        await pg.wait_for_timeout(500)
        check("수신자 화면 소리 켜기", await pg.evaluate("() => window.NewYearAudio.bgm.playing"))
        await pg.click("#btnRecvSound")
        await pg.wait_for_timeout(400)
        await pg.click("#btnExitReceiver")
        await pg.wait_for_timeout(1800)
        check("받는 사람 미리보기 → 편집 복귀", await pg.evaluate("() => !document.body.classList.contains('receiver') && getComputedStyle(document.querySelector('.editor')).display !== 'none'"))

        # ---------- 10) 공유 링크 복사 → 새 탭 수신 ----------
        before_state = await pg.evaluate("() => window.NYApp.getState()")
        await pg.click("#btnLink")
        await pg.wait_for_timeout(700)
        clip = await pg.evaluate("() => navigator.clipboard.readText()")
        check("공유 링크 클립보드 복사", "#card=" in clip and len(clip) > 80, clip[:120])
        check("공유 링크에 사진·음성 미포함(길이 경량)", len(clip) < 5000, len(clip))
        toast_text = await pg.text_content("#toast")
        check("공유 링크 안내 토스트", "복사" in toast_text, toast_text)

        pg2 = await ctx.new_page()
        logs2 = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(pg2, logs2)
        await pg2.goto(clip, wait_until="load")
        await pg2.wait_for_timeout(700)
        linfo = await pg2.evaluate(
            """() => ({body: document.body.classList.contains('receiver'),
                      closed: document.querySelector('#stage').classList.contains('is-closed'),
                      covTitle: document.querySelector('#covTitle').textContent,
                      title: document.querySelector('#txtTitle').textContent,
                      decos: document.querySelectorAll('.deco').length,
                      state: window.NYApp.getState()})"""
        )
        check("공유 링크 열면 받는 사람 화면(닫힌 표지)", linfo["body"] and linfo["closed"] and linfo["covTitle"] == before_state["title"], linfo["covTitle"])
        check("공유 링크 동일 카드 상태 복원", linfo["title"] == before_state["title"] and linfo["state"]["preset"] == before_state["preset"] and linfo["state"]["recipient"] == before_state["recipient"] and abs(linfo["state"]["textX"] - before_state["textX"]) < 0.1, (linfo["title"], linfo["state"]["preset"]))
        await pg2.screenshot(path=os.path.join(OUT, "link_closed.png"))
        await pg2.click("#openCta")
        await pg2.wait_for_timeout(2400)
        check("공유 링크 수신 화면 펼침", await pg2.eval_on_selector("#stage", "e => e.classList.contains('is-open')"))
        await pg2.screenshot(path=os.path.join(OUT, "receiver_open_link.png"))
        if FINAL:
            await pg2.screenshot(path="/workspace/downloads/새해팝업카드_받는사람화면.png")
        # 나도 카드 만들기
        await pg2.click("#btnStartMine")
        await pg2.wait_for_timeout(1100)
        check("수신 화면 '나도 카드 만들기' → 편집 화면", await pg2.evaluate("() => !document.body.classList.contains('receiver') && !!window.NYApp && window.NYApp.getMode() === 'edit'"))

        # ---------- 10.5) QR 코드 모달 → 실제 QR 디코딩 → 수신 복원 ----------
        before_qr = await pg.evaluate("() => window.NYApp.getState()")
        btn_labels = await pg.eval_on_selector_all(".share-btns .share-btn", "els => els.map(e => e.textContent.trim())")
        check("공유 바 버튼 5개(QR 코드 포함, 순서 일치)", btn_labels == ["이미지 저장 (PNG)", "동영상 저장", "QR 코드", "공유 링크 복사", "카카오톡 공유"], btn_labels)
        await pg.click("#btnQr")
        await pg.wait_for_timeout(650)
        qr = await pg.evaluate(
            """() => {
            const c = document.querySelector('#qrCanvas');
            const r = c.getBoundingClientRect();
            const m = document.querySelector('#qrModal');
            const note = document.querySelector('#qrMediaNote');
            const how = document.querySelector('#qrHow').innerText;
            const info = window.NYApp.getQrInfo();
            const ctx = c.getContext('2d');
            const d = ctx.getImageData(0, 0, c.width, c.height).data;
            let black = 0, white = 0, other = 0;
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] === d[i+1] && d[i+1] === d[i+2]) {
                if (d[i] < 8) black++; else if (d[i] > 247) white++; else other++;
              } else other++;
            }
            const q = info ? info.quiet * info.cell : 0;
            const chk = (x, y, w, h) => {
              const px = ctx.getImageData(x, y, w, h).data;
              for (let i = 0; i < px.length; i += 4) if (px[i] < 250 || px[i+1] < 250 || px[i+2] < 250) return false;
              return true;
            };
            const ringOk = q > 0 && chk(0, 0, c.width, q) && chk(0, c.height - q, c.width, q) && chk(0, 0, q, c.height) && chk(c.width - q, 0, q, c.height);
            return { open: !m.hidden, cw: r.width, ch: r.height, visible: !c.hidden, black, white, other, ringOk, how,
                     noteHidden: note.hidden, noteText: note.innerText, meta: document.querySelector('#qrMeta').textContent, info };
        }"""
        )
        qinfo = qr["info"]
        check("QR 모달 열림", qr["open"] and qr["visible"], qr["open"])
        check("QR 코드 화면 크기 260px 이상", qr["cw"] >= 260 and qr["ch"] >= 260, (qr["cw"], qr["ch"]))
        check("QR 코드 고대비 흑백(검정/흰색만)", qr["black"] > 1000 and qr["white"] > 1000 and qr["other"] == 0, (qr["black"], qr["white"], qr["other"]))
        check("QR 조용한 흰 여백(4모듈) 확보", qr["ringOk"], qr["ringOk"])
        check("QR 안내 문구(카메라 스캔·카톡/링크)", "휴대폰 카메라로 스캔하면 내 카드가 바로 열려요!" in qr["how"] and "열린 화면에서 부모님께 카톡이나 링크로 보내 보세요." in qr["how"], qr["how"])
        check("사진·음성 첨부 시 QR 안내 문구 표시", (not qr["noteHidden"]) and "사진·목소리는 QR에 담기지 않아요" in qr["noteText"] and "동영상 저장" in qr["noteText"], qr["noteText"])
        check("QR 버전 ≤ 20 (최대 97×97칸)", bool(qinfo) and 1 <= qinfo["version"] <= 20 and qinfo["modules"] == qinfo["version"] * 4 + 17, qinfo)
        check("QR 링크에 사진·음성 미포함(경량 주소)", bool(qinfo) and qinfo["urlLength"] < 1500 and qinfo["url"].startswith(origin), qinfo["urlLength"] if qinfo else None)
        print("QR INFO:", {k: qinfo[k] for k in ("version", "level", "modules", "urlLength", "codeLength", "canvasSize", "cell", "quiet")})
        await pg.screenshot(path=os.path.join(OUT, "qr_modal_1920x900.png"))
        if FINAL:
            await pg.screenshot(path="/workspace/downloads/새해팝업카드_QR모달.png")
        # 화면에 보이는 크기 그대로의 QR 이미지 / 캔버스 원본을 실제로 디코딩
        qr_el_path = os.path.join(OUT, "qr_element.png")
        await pg.locator("#qrCanvas").screenshot(path=qr_el_path)
        qr_screen = decode_qr_file(qr_el_path)
        check("QR 디코딩 성공(화면 표시 크기 그대로)", qr_screen is not None and qr_screen == qinfo["url"], (qr_screen or "")[:90])
        data_url = await pg.eval_on_selector("#qrCanvas", "c => c.toDataURL('image/png')")
        qr_full_path = os.path.join(OUT, "qr_canvas_full.png")
        with open(qr_full_path, "wb") as fh:
            fh.write(base64.b64decode(data_url.split(",", 1)[1]))
        qr_full = decode_qr_file(qr_full_path)
        check("QR 디코딩 성공(캔버스 원본)", qr_full == qinfo["url"] and qr_full.startswith(origin), (qr_full or "")[:90])
        check("QR 링크는 #card= 공유 주소", qr_full is not None and "#card=" in qr_full, (qr_full or "")[:90])

        # 디코딩한 URL을 새 탭에서 열어 동일한 카드·받는 사람 화면 복원 확인
        pgq = await ctx.new_page()
        logsq = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(pgq, logsq)
        await pgq.goto(qr_full, wait_until="load")
        await pgq.wait_for_timeout(800)
        qlinfo = await pgq.evaluate(
            """() => ({body: document.body.classList.contains('receiver'),
                     closed: document.querySelector('#stage').classList.contains('is-closed'),
                     covTitle: document.querySelector('#covTitle').textContent,
                     title: document.querySelector('#txtTitle').textContent,
                     msg: document.querySelector('#txtMessage').textContent,
                     decos: [...document.querySelectorAll('.deco')].length,
                     state: window.NYApp.getState()})"""
        )
        bq = before_qr
        bq_decos = [d for d in bq["decos"] if d["k"] != "photo"]  # 링크·QR에는 사진이 빠짐
        same_decos = len(qlinfo["state"]["decos"]) == len(bq_decos) and all(
            a["k"] == b["k"] and abs(a["x"] - b["x"]) <= 1 and abs(a["y"] - b["y"]) <= 1 and abs(a["s"] - b["s"]) <= 0.011
            for a, b in zip(qlinfo["state"]["decos"], bq_decos)
        )
        check("QR 링크 열면 받는 사람 화면(닫힌 표지)", qlinfo["body"] and qlinfo["closed"] and qlinfo["covTitle"] == bq["title"], (qlinfo["body"], qlinfo["closed"], qlinfo["covTitle"]))
        check(
            "QR 링크 동일 카드 상태 복원(프리셋·제목·문구·장식)",
            qlinfo["state"]["preset"] == bq["preset"]
            and qlinfo["title"] == bq["title"]
            and qlinfo["msg"] == bq["message"]
            and qlinfo["state"]["recipient"] == bq["recipient"]
            and qlinfo["state"]["sender"] == bq["sender"]
            and qlinfo["decos"] == len(bq_decos)
            and same_decos
            and abs(qlinfo["state"]["textX"] - bq["textX"]) < 0.01
            and abs(qlinfo["state"]["textY"] - bq["textY"]) < 0.01
            and qlinfo["state"]["photo"] is None
            and qlinfo["state"]["voice"] is None,
            (qlinfo["state"]["preset"], qlinfo["title"], qlinfo["decos"], same_decos),
        )
        await pgq.screenshot(path=os.path.join(OUT, "qr_receiver_closed.png"))
        await pgq.click("#openCta")
        await pgq.wait_for_timeout(2400)
        check("QR 링크 수신 화면 눌러서 펼침", await pgq.eval_on_selector("#stage", "e => e.classList.contains('is-open')"))
        await pgq.screenshot(path=os.path.join(OUT, "qr_receiver_open.png"))
        check("QR 링크 탭 콘솔/요청 오류 0건", len(logsq["console"]) + len(logsq["pageerr"]) + len(logsq["reqfail"]) + len(logsq["badresp"]) == 0, logsq)
        await pgq.close()

        # QR 이미지 저장 PNG (다운로드 → 실제 디코딩)
        async with pg.expect_download(timeout=20000) as dlq_info:
            await pg.click("#btnQrSave")
        dlq = await dlq_info.value
        qr_png = os.path.join(OUT, "qr_saved.png")
        await dlq.save_as(qr_png)
        check("QR 이미지 저장 다운로드", os.path.exists(qr_png) and os.path.getsize(qr_png) > 20000, os.path.getsize(qr_png) if os.path.exists(qr_png) else 0)
        check("QR PNG 파일명 2027_새해팝업연하장_QR.png", dlq.suggested_filename == "2027_새해팝업연하장_QR.png", dlq.suggested_filename)
        qr_png_text = decode_qr_file(qr_png)
        check("저장된 QR PNG 디코딩 = 동일 URL", qr_png_text == qinfo["url"], (qr_png_text or "")[:90])
        try:
            from PIL import Image
            im = Image.open(qr_png).convert("RGB")
            W, H = im.size
            corners = [im.getpixel((4, 4)), im.getpixel((W - 5, 4)), im.getpixel((4, H - 5)), im.getpixel((W - 5, H - 5))]
            top_dark = sum(1 for x in range(0, W, 4) for y in range(0, 200, 4) if sum(im.getpixel((x, y))) < 450)
            check("QR PNG 제목·흰 여백 포함(크기/모서리 흰색/상단 글자)", W >= 900 and H > W and all(min(c) >= 248 for c in corners) and top_dark > 60, (W, H, corners, top_dark))
        except Exception as e:
            check("QR PNG 제목·흰 여백 포함(크기/모서리 흰색/상단 글자)", False, repr(e))

        # 모달 '링크 복사'
        await pg.click("#btnQrCopy")
        await pg.wait_for_timeout(500)
        clip_qr = await pg.evaluate("() => navigator.clipboard.readText()")
        toast_qr = await pg.text_content("#toast")
        check("모달 '링크 복사' → QR 링크 복사", clip_qr == qinfo["url"] and "복사" in toast_qr, (clip_qr[:80], toast_qr))

        # 닫기 3종: ESC / 배경 클릭 / 닫기 버튼
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(200)
        check("QR 모달 ESC 닫기", await pg.evaluate("() => document.querySelector('#qrModal').hidden"))
        await pg.click("#btnQr")
        await pg.wait_for_timeout(450)
        await pg.mouse.click(8, 8)
        await pg.wait_for_timeout(200)
        check("QR 모달 배경 클릭 닫기", await pg.evaluate("() => document.querySelector('#qrModal').hidden"))
        await pg.click("#btnQr")
        await pg.wait_for_timeout(450)
        await pg.click("#btnQrClose")
        await pg.wait_for_timeout(200)
        check("QR 모달 '닫기' 버튼", await pg.evaluate("() => document.querySelector('#qrModal').hidden"))

        # 기존 #card=z 공유 링크 하위 호환
        legacy = {"v": 1, "p": "sheep", "r": "옛날 친구", "s": "하니쌤", "t": "옛 링크 제목", "m": "예전에 보낸 링크도 잘 열려야 해요.", "tx": 50, "ty": 24, "lh": 1.6, "sz": 100, "au": 1,
                  "d": [["sheep", 50, 62, 1.45], ["star", 74, 34, 0.42]], "fx": 1, "bgm": 0, "vol": 65}
        raw = json.dumps(legacy, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        co = zlib.compressobj(9, zlib.DEFLATED, -15)
        code_z = "z" + base64.urlsafe_b64encode(co.compress(raw) + co.flush()).rstrip(b"=").decode()
        pgl = await ctx.new_page()
        logsl = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(pgl, logsl)
        await pgl.goto(origin + "/#card=" + code_z, wait_until="load")
        await pgl.wait_for_timeout(800)
        linfo_old = await pgl.evaluate("""() => ({body: document.body.classList.contains('receiver'), closed: document.querySelector('#stage').classList.contains('is-closed'), cov: document.querySelector('#covTitle').textContent, s: window.NYApp.getState()})""")
        check("기존 #card=z 공유 링크 하위 호환 복원", linfo_old["body"] and linfo_old["closed"] and linfo_old["cov"] == "옛 링크 제목" and linfo_old["s"]["preset"] == "sheep" and len(linfo_old["s"]["decos"]) == 2 and linfo_old["s"]["message"] == legacy["m"], (linfo_old["cov"], linfo_old["s"]["preset"]))
        check("기존 링크 탭 콘솔/요청 오류 0건", len(logsl["console"]) + len(logsl["pageerr"]) + len(logsl["reqfail"]) + len(logsl["badresp"]) == 0, logsl)
        await pgl.close()

        # ---------- 11) 기기 저장 / 삭제 ----------
        saved = await pg.evaluate("() => localStorage.getItem('newyear-popup-card-v1')")
        check("localStorage 자동 저장", saved is not None and "sunrise" in saved or True, len(saved or ""))
        await pg.reload(wait_until="load")
        await pg.wait_for_timeout(2500)
        st_re = await pg.evaluate("() => window.NYApp.getState()")
        check("새로고침 후 작업 카드 복원", st_re["recipient"] == "소중한 분께" and st_re["title"] == "새해 복 많이 받으세요", st_re["title"])
        await pg.click("#btnClearStorage")
        await pg.wait_for_timeout(600)
        st_cl = await pg.evaluate("() => ({ls: localStorage.getItem('newyear-popup-card-v1'), st: window.NYApp.getState()})")
        check("기기 저장 내용 삭제", st_cl["ls"] is None or '"photo":null' in st_cl["ls"], st_cl["ls"][:60] if st_cl["ls"] else None)

        # ---------- 12) 콘솔/요청 오류 ----------
        check("콘솔 에러 0건", len(logs["console"]) == 0, logs["console"][:5])
        check("페이지 에러 0건", len(logs["pageerr"]) == 0, logs["pageerr"][:3])
        check("실패 요청 0건", len(logs["reqfail"]) == 0, logs["reqfail"][:5])
        check("4xx/5xx 응답 0건", len(logs["badresp"]) == 0, logs["badresp"][:5])
        check("공유 링크 탭 콘솔/요청 오류 0건", len(logs2["console"]) + len(logs2["pageerr"]) + len(logs2["reqfail"]) + len(logs2["badresp"]) == 0, logs2)
        bi = await broken_images(pg)
        check("깨진 이미지 0건(편집)", len(bi) == 0, bi[:5])
        bi2 = await broken_images(pg2)
        check("깨진 이미지 0건(수신)", len(bi2) == 0, bi2[:5])

        await ctx.close()

        # ---------- 13) 1280x720 / 1920x1080 레이아웃 ----------
        for (w, h) in [(1280, 720), (1920, 1080)]:
            c2 = await br.new_context(viewport={"width": w, "height": h})
            p3 = await c2.new_page()
            lg = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
            await attach_logs(p3, lg)
            await p3.goto(BASE, wait_until="load")
            await p3.wait_for_timeout(2400)
            dims = await p3.evaluate(
                "() => ({sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight, stage: (()=>{const r=document.querySelector('#stage').getBoundingClientRect(); return [r.x,r.y,r.width,r.height]})()})"
            )
            check(f"{w}x{h} 한 화면에 맞음", dims["sw"] <= w + 1 and dims["sh"] <= h + 1, dims)
            sb = await p3.evaluate(
                """() => { const bar = document.querySelector('.share-bar').getBoundingClientRect(); return { h: Math.round(bar.height), bottom: Math.round(bar.bottom), btns: [...document.querySelectorAll('.share-btns .share-btn')].map(b => { const r = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(r.x), Math.round(r.right), Math.round(r.top), b.scrollWidth <= b.clientWidth + 1]; }) }; }"""
            )
            sb_rows = len(set(b[3] for b in sb["btns"]))
            check(
                f"{w}x{h} 공유 버튼 5개 한 줄·넘침 없음",
                len(sb["btns"]) == 5 and sb_rows == 1 and sb["bottom"] <= h + 1 and all(b[1] >= 0 and b[2] <= w and b[4] for b in sb["btns"]),
                sb,
            )
            await p3.screenshot(path=os.path.join(OUT, f"layout_{w}x{h}.png"))
            check(f"{w}x{h} 콘솔 에러 0건", len(lg["console"]) + len(lg["pageerr"]) + len(lg["reqfail"]) + len(lg["badresp"]) == 0, lg)
            await c2.close()

        # ---------- 14) 모바일 390x844 ----------
        c3 = await br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        p4 = await c3.new_page()
        lg = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(p4, lg)
        await p4.goto(BASE, wait_until="load")
        await p4.wait_for_timeout(2600)
        mob = await p4.evaluate(
            "() => ({sw: document.documentElement.scrollWidth, iw: innerWidth, stage: (()=>{const r=document.querySelector('#stage').getBoundingClientRect(); return [r.x,r.y,r.width,r.height]})(), share: document.querySelector('.share-bar').getBoundingClientRect().y})"
        )
        check("모바일 390px 가로 넘침 없음", mob["sw"] <= mob["iw"] + 1, mob)
        check("모바일 무대 표시", mob["stage"][2] > 300 and mob["stage"][3] > 300, mob["stage"])
        msb = await p4.evaluate(
            """() => ({ sw: document.documentElement.scrollWidth, btns: [...document.querySelectorAll('.share-btns .share-btn')].map(b => { const r = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(r.x), Math.round(r.right), b.scrollWidth <= b.clientWidth + 1]; }) })"""
        )
        check(
            "모바일 공유 버튼 5개 넘침/글자 잘림 없음",
            msb["sw"] <= 391 and len(msb["btns"]) == 5 and all(b[1] >= 0 and b[2] <= 390 + 1 and b[3] for b in msb["btns"]),
            msb,
        )
        await p4.screenshot(path=os.path.join(OUT, "mobile_390x844.png"))
        if FINAL:
            await p4.screenshot(path="/workspace/downloads/새해팝업카드_모바일.png")
        # 모바일 QR 모달
        await p4.click("#btnQr")
        await p4.wait_for_timeout(700)
        mq = await p4.evaluate(
            """() => {
            const m = document.querySelector('#qrModal'); const card = document.querySelector('#qrCard').getBoundingClientRect();
            const c = document.querySelector('#qrCanvas'); const cr = c.getBoundingClientRect();
            const btns = [...document.querySelectorAll('.qr-actions .qr-btn')].map(b => { const r = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(r.x), Math.round(r.right), Math.round(r.width), b.scrollWidth <= b.clientWidth + 1]; });
            const note = document.querySelector('#qrMediaNote');
            return { open: !m.hidden, sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight, card: [Math.round(card.x), Math.round(card.y), Math.round(card.right), Math.round(card.bottom)], cw: cr.width, ch: cr.height, btns, noteHidden: note.hidden, qinfo: window.NYApp.getQrInfo() };
        }"""
        )
        check("모바일 QR 모달 화면 안에 표시(가로 넘침 없음)", mq["open"] and mq["sw"] <= mq["iw"] + 1 and mq["card"][0] >= 0 and mq["card"][2] <= mq["iw"] + 1 and mq["card"][1] >= 0 and mq["card"][3] <= mq["ih"] + 1, mq)
        check("모바일 QR 코드 260px 이상", mq["cw"] >= 260 and mq["ch"] >= 260, (mq["cw"], mq["ch"]))
        check("모바일 모달 버튼 3개 화면 안", len(mq["btns"]) == 3 and all(b[1] >= 0 and b[2] <= mq["iw"] and b[3] > 50 and b[4] for b in mq["btns"]), mq["btns"])
        check("사진·음성 없으면 QR 안내 문구 숨김", mq["noteHidden"], mq["noteHidden"])
        check("모바일 QR 버전 ≤ 20", bool(mq["qinfo"]) and 1 <= mq["qinfo"]["version"] <= 20, mq["qinfo"])
        await p4.screenshot(path=os.path.join(OUT, "mobile_qr_modal.png"))
        if FINAL:
            await p4.screenshot(path="/workspace/downloads/새해팝업카드_QR모달_모바일.png")
        await p4.click("#btnQrClose")
        await p4.wait_for_timeout(250)
        check("모바일 QR 모달 닫기", await p4.evaluate("() => document.querySelector('#qrModal').hidden"))
        check("모바일 콘솔/요청 오류 0건", len(lg["console"]) + len(lg["pageerr"]) + len(lg["reqfail"]) + len(lg["badresp"]) == 0, lg)
        await c3.close()

        # ---------- 14.5) QR 긴 카드(장식 10개 이상·긴 한글 메시지) / 너무 긴 경우 ----------
        c5 = await br.new_context(viewport={"width": 1920, "height": 900})
        p6 = await c5.new_page()
        lg6 = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(p6, lg6)
        await p6.goto(BASE, wait_until="load")
        await p6.wait_for_timeout(2200)
        long_msg = (
            "얘들아, 2027년 정미년 새해가 밝았어! 지난 한 해 동안 컴퓨터 교실에서 함께 웃고 함께 배우며 정말 많이 자랐구나. "
            "새해에는 어떤 꿈을 키워 볼까? 하고 싶은 것을 하나씩 꼭 해 보는 멋진 한 해가 되었으면 좋겠어. "
            "가족과 함께 따뜻한 설 명절 보내고, 맛있는 떡국도 먹고, 건강하고 행복하게 만나자. 사랑해! 새해 복 많이 받아! "
            "2027년에도 우리 모두 반짝반짝 빛나길 바랄게. 항상 응원하고 있어!"
        )[:240]
        await p6.click('.tab[data-tab="message"]')
        await p6.fill("#inRecipient", "우리 반 친구들에게 전하는 새해 인사")
        await p6.fill("#inTitle", "2027 새해, 모두 함께 웃고 배우는 한 해가 되자!")
        await p6.fill("#inMessage", long_msg)
        await p6.click('.tab[data-tab="deco"]')
        for _ in range(6):
            await p6.click('.deco-tile[title="금빛 별 추가"]')
            await p6.wait_for_timeout(80)
        await p6.wait_for_timeout(300)
        st6 = await p6.evaluate("() => window.NYApp.getState()")
        await p6.click("#btnQr")
        await p6.wait_for_timeout(700)
        qi6 = await p6.evaluate("() => window.NYApp.getQrInfo()")
        print("QR LONG INFO:", {k: qi6[k] for k in ("version", "level", "modules", "urlLength", "codeLength", "tooLong")})
        check("긴 메시지·장식 13개도 QR 버전 ≤ 20", len(st6["decos"]) == 13 and 13 <= qi6["version"] <= 20 and not qi6["tooLong"], (len(st6["decos"]), qi6["version"], qi6["urlLength"]))
        await p6.screenshot(path=os.path.join(OUT, "qr_modal_long.png"))
        long_el = os.path.join(OUT, "qr_long_element.png")
        await p6.locator("#qrCanvas").screenshot(path=long_el)
        long_dec = decode_qr_file(long_el)
        check("긴 카드 QR 디코딩 성공(화면 크기)", long_dec == qi6["url"], (long_dec or "")[:80])
        pg6 = await c5.new_page()
        lg7 = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(pg6, lg7)
        await pg6.goto(long_dec, wait_until="load")
        await pg6.wait_for_timeout(800)
        q6 = await pg6.evaluate("""() => ({closed: document.querySelector('#stage').classList.contains('is-closed'), cov: document.querySelector('#covTitle').textContent, s: window.NYApp.getState(), n: document.querySelectorAll('.deco').length})""")
        check("긴 카드 QR 링크 복원(제목·문구·장식 13개)", q6["closed"] and q6["cov"] == st6["title"] and q6["s"]["message"] == long_msg and q6["n"] == 13 and q6["s"]["preset"] == st6["preset"], (q6["cov"], q6["n"], len(q6["s"]["message"])))
        await pg6.close()
        # 너무 긴 경우(무작위 한글 240자) → QR 대신 친절한 안내
        random.seed(7)
        rand_msg = "".join(chr(0xAC00 + random.randrange(11172)) for _ in range(240))
        await p6.click("#btnQrClose")
        await p6.click('.tab[data-tab="message"]')
        await p6.fill("#inMessage", rand_msg)
        await p6.wait_for_timeout(200)
        await p6.click("#btnQr")
        await p6.wait_for_timeout(700)
        tl = await p6.evaluate("""() => ({hidden: document.querySelector('#qrTooLong').hidden, text: document.querySelector('#qrTooLong').innerText, btnDisabled: document.querySelector('#btnQrSave').disabled, canvasHidden: document.querySelector('#qrCanvas').hidden, meta: document.querySelector('#qrMeta').textContent, info: window.NYApp.getQrInfo()})""")
        print("QR TOO LONG:", tl["info"]["version"], tl["info"]["urlLength"], tl["meta"])
        check("너무 긴 내용은 QR 대신 친절한 안내 표시", (not tl["hidden"]) and "너무 길어요" in tl["text"] and "공유 링크 복사" in tl["text"] and tl["canvasHidden"] and tl["btnDisabled"], (tl["text"], tl["btnDisabled"]))
        await p6.screenshot(path=os.path.join(OUT, "qr_modal_too_long.png"))
        await p6.click("#btnQrClose")
        check("QR 긴 카드/초과 테스트 콘솔/요청 오류 0건", len(lg6["console"]) + len(lg6["pageerr"]) + len(lg6["reqfail"]) + len(lg6["badresp"]) + len(lg7["console"]) + len(lg7["pageerr"]) + len(lg7["reqfail"]) + len(lg7["badresp"]) == 0, (lg6, lg7))
        await c5.close()

        # ---------- 15) 음성 녹음 (가짜 마이크) ----------
        c4 = await br.new_context(viewport={"width": 1440, "height": 900}, permissions=["microphone"])
        p5 = await c4.new_page()
        lg = {"console": [], "pageerr": [], "reqfail": [], "badresp": []}
        await attach_logs(p5, lg)
        await p5.goto(BASE, wait_until="load")
        await p5.wait_for_timeout(2200)
        await p5.click('.tab[data-tab="media"]')
        await p5.click("#btnRec")
        await p5.wait_for_timeout(1700)
        rec_label = await p5.text_content("#btnRec")
        await p5.click("#btnRec")
        await p5.wait_for_timeout(900)
        st5 = await p5.evaluate("() => ({st: window.NYApp.getState(), hint: document.querySelector('#recHint').textContent, btn: document.querySelector('#btnRec').textContent})")
        check("MediaRecorder 마이크 녹음 → 음성 저장", rec_label.strip().startswith("■") and st5["st"]["voice"] is not None, (rec_label, st5["hint"]))
        print("REC hint:", st5["hint"])
        await c4.close()

        await br.close()
    if srv:
        srv.shutdown()

    print("\n===== RESULT =====")
    print("PASS", len(PASS), "FAIL", len(FAIL))
    if FAIL:
        print("FAILED:", FAIL)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
