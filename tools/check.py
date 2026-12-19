"""サイトをローカルで開いて確認する。GTM/GA4 への通信は遮断し、外部へは何も送らない。"""
import http.server, threading, functools, sys, os, json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

SITE = os.path.abspath(sys.argv[1]); OUT = os.path.abspath(sys.argv[2])
os.makedirs(OUT, exist_ok=True)
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=SITE)
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:8765/"

pages = ["", "explain/", "about/", "privacy/", "contact/"] + [f"explain/q{n:02d}.html" for n in range(1, 21)]
hosts, errors, broken = set(), [], []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    # 計測タグへの通信は遮断（テストで本番のGA4にデータを送らないため）
    def route(r):
        h = urlparse(r.request.url).hostname
        hosts.add(h)
        if h and ("googletagmanager" in h or "google-analytics" in h): return r.abort()
        if h in ("127.0.0.1", "fonts.googleapis.com", "fonts.gstatic.com"): return r.continue_()
        return r.abort()
    ctx.route("**/*", route)
    pg = ctx.new_page()
    pg.on("console", lambda m: m.type == "error" and errors.append((pg.url, m.text)))
    pg.on("pageerror", lambda e: errors.append((pg.url, str(e))))
    for u in pages:
        r = pg.goto(BASE + u)
        if r.status != 200: broken.append((u, r.status))
        # ページ内リンクの存在確認
        for href in pg.eval_on_selector_all("a[href]", "els => els.map(e => e.href)"):
            if href.startswith(BASE):
                code = pg.request.get(href.split("#")[0]).status
                if code != 200: broken.append((u, href, code))
        if u in ("", "explain/", "about/", "privacy/", "contact/", "explain/q02.html", "explain/q16.html"):
            name = (u.strip("/").replace("/", "_").replace(".html", "") or "top")
            pg.screenshot(path=f"{OUT}/{name}.png", full_page=True)
    # 問い合わせ：ボタンで表示される
    pg.goto(BASE + "contact/"); pg.click("#show-mail")
    mail = pg.inner_text("#mail")
    # テスト本体：通しで解いてイベントを確認
    pg.goto(BASE)
    pg.click("#start")
    for i in range(20):
        pg.click("#opts .opt >> nth=0")
        pg.click("#next")
    pg.click("#m-ok")
    pg.wait_for_timeout(800)
    pg.screenshot(path=f"{OUT}/result.png", full_page=False)
    sub = pg.inner_text("#sub"); rank = pg.inner_text("#rank"); iq = pg.inner_text("#iq")
    with pg.expect_popup() as pop: pg.click("#share")
    events = pg.evaluate("dataLayer.filter(e => e.event && e.event.startsWith('iq_')).map(e => e.event)")
    complete = pg.evaluate("dataLayer.find(e => e.event === 'iq_test_complete')")
    pg.click("#retry"); pg.click("#opts .opt >> nth=0")
    pg.goto(BASE + "about/")  # 途中で離脱
    b.close()
srv.shutdown()
from collections import Counter
print("broken:", broken or "none")
print("errors:", errors or "none")
print("external hosts requested:", sorted(h for h in hosts if h != "127.0.0.1"))
print("mail shown:", mail)
print("result:", iq, rank, "|", sub)
print("events:", dict(Counter(events)))
print("complete:", json.dumps(complete, ensure_ascii=False))
