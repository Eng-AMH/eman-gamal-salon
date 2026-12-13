import sys,os
from playwright.sync_api import sync_playwright
from menu_fixture import install
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); B="http://localhost:8799/"
with sync_playwright() as p:
    br=p.chromium.launch()
    def page(w,h,lang):
        ctx=br.new_context(viewport={"width":w,"height":h},device_scale_factor=1); install(ctx); ctx.add_init_script(f"localStorage.L='{lang}'")
        pg=ctx.new_page(); pg.goto(B); pg.wait_for_selector(".sc"); pg.wait_for_timeout(900); return pg
    # desktop EN: services + opened stages
    pg=page(1440,1000,"en")
    pg.evaluate("document.getElementById('services').scrollIntoView()"); pg.click(".sc.grp summary"); pg.wait_for_timeout(900); pg.screenshot(path=f"{OUT}/d-en-stages.png")
    # desktop AR: stages open
    pg=page(1440,1000,"ar")
    pg.evaluate("document.getElementById('services').scrollIntoView()"); pg.click(".sc.grp summary"); pg.wait_for_timeout(900); pg.screenshot(path=f"{OUT}/d-ar-stages.png")
    # mobile AR: stages + sticky, mobile menu open
    pg=page(390,844,"ar")
    pg.evaluate("document.getElementById('services').scrollIntoView()"); pg.click(".sc.grp summary"); pg.wait_for_timeout(900)
    pg.evaluate("scrollBy(0,330)"); pg.wait_for_timeout(500); pg.screenshot(path=f"{OUT}/m-ar-stages.png")
    pg.evaluate("scrollTo(0,0)"); pg.click(".mb"); pg.wait_for_timeout(600); pg.screenshot(path=f"{OUT}/m-ar-menu.png")
    br.close()
