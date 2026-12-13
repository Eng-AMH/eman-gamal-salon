import sys,os
from playwright.sync_api import sync_playwright
from menu_fixture import install
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
B="http://localhost:8799/"
VP={"d":(1440,1000),"m":(390,844)}
with sync_playwright() as p:
    br=p.chromium.launch()
    for k,(w,h) in VP.items():
        for lang in ("ar","en"):
            ctx=br.new_context(viewport={"width":w,"height":h},locale="ar-EG" if lang=="ar" else "en-US",device_scale_factor=1,reduced_motion="reduce")
            install(ctx); ctx.add_init_script(f"localStorage.L='{lang}'")
            pg=ctx.new_page(); pg.goto(B); pg.wait_for_selector(".sc"); pg.wait_for_timeout(1200)
            pg.screenshot(path=f"{OUT}/{k}-{lang}-fold.png")
            H=pg.evaluate("document.body.scrollHeight")
            for y in range(0,H,400): pg.evaluate(f"scrollTo(0,{y})"); pg.wait_for_timeout(60)
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
            pg.evaluate("document.getElementById('services').scrollIntoView()"); pg.wait_for_timeout(700)
            pg.screenshot(path=f"{OUT}/{k}-{lang}-services.png")
            pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(300)
            pg.screenshot(path=f"{OUT}/{k}-{lang}-full.png",full_page=True)
            ctx.close()
    br.close()
