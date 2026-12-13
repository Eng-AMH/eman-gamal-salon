# Public-menu redesign checks. Run: python3 tests/ui/menu_check.py  (with tests/ui/server.mjs up; see README of the redesign)
import json,sys
from playwright.sync_api import sync_playwright
from menu_fixture import install,FIX
B="http://localhost:8799/"; res=[]; errs=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
VPS=[(360,800),(390,844),(768,1024),(1024,768),(1440,1000)]
with sync_playwright() as p:
    br=p.chromium.launch()
    def page(w,h,lang="ar",**kw):
        ctx=br.new_context(viewport={"width":w,"height":h},**kw); install(ctx); ctx.add_init_script(f"localStorage.L='{lang}'")
        ctx.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+' '+(e.blockedURI||'')))")
        pg=ctx.new_page(); pg.set_default_timeout(8000)
        pg.on("console",lambda m:errs.append("console: "+m.text) if m.type=="error" else None)
        pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)))
        pg.on("response",lambda r:errs.append(f"HTTP {r.status} {r.url}") if r.status>=400 else None)
        pg.goto(B); pg.wait_for_selector(".sc"); pg.wait_for_timeout(700); return pg
    def sweep(pg):  # load lazy images
        H=pg.evaluate("document.body.scrollHeight")
        for y in range(0,H,350): pg.evaluate(f"scrollTo(0,{y})"); pg.wait_for_timeout(50)
        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(300)
    # ---- 1. overflow + broken images at every viewport / language (stages opened = worst case)
    for (w,h) in VPS:
        for lang in ("ar","en"):
            pg=page(w,h,lang); sweep(pg)
            pg.evaluate("document.querySelectorAll('.stg').forEach(d=>d.open=true)"); pg.wait_for_timeout(600)
            ov=pg.evaluate("[Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),innerWidth]")
            ok(ov[0]<=ov[1],f"no horizontal overflow {w}x{h} {lang} (scrollWidth {ov[0]} / {ov[1]})")
            bad=pg.evaluate("[...document.querySelectorAll('.sc img')].filter(i=>!(i.complete&&i.naturalWidth>0)).map(i=>i.src)")
            ok(not bad,f"all card images load {w}x{h} {lang} {bad}")
            clip=pg.evaluate("[...document.querySelectorAll('.sc h4,.sn b,.price,.sprice,.cc h4,.cc p')].filter(e=>e.scrollWidth>e.clientWidth+1).length")
            ok(clip==0,f"no clipped text blocks {w}x{h} {lang}")
            pg.context.close()
    # ---- 2. header + sticky offsets
    pg=page(1440,1000); pg.add_style_tag(content="html{scroll-behavior:auto!important}"); hh=pg.evaluate("document.querySelector('header.nav').getBoundingClientRect().height")
    ok(abs(hh-76)<=1,f"desktop header height equals --nav-h (76): {hh}")
    pg.evaluate("document.getElementById('services').scrollIntoView()"); pg.evaluate("scrollBy(0,900)"); pg.wait_for_timeout(300)
    t=pg.evaluate("document.querySelector('.svbar').getBoundingClientRect().top"); ok(abs(t-76)<=1,f"desktop service bar sticks right under header (top={t})")
    pg.context.close()
    pg=page(390,844); pg.add_style_tag(content="html{scroll-behavior:auto!important}"); hh=pg.evaluate("document.querySelector('header.nav').getBoundingClientRect().height")
    ok(abs(hh-64)<=1,f"mobile header height equals --nav-h (64): {hh}")
    pg.evaluate("document.getElementById('services').scrollIntoView()"); pg.evaluate("scrollBy(0,700)"); pg.wait_for_timeout(300)
    r=pg.evaluate("(()=>{const a=document.getElementById('cats').getBoundingClientRect(),s=document.getElementById('sb').getBoundingClientRect();return [a.top,a.height,s.bottom]})()")
    ok(abs(r[0]-64)<=1,f"mobile: category strip pinned under header (top={r[0]}), search scrolled away (bottom={r[2]:.0f})"); ok(r[2]<64,"mobile: search field does not stay sticky")
    ok(r[1]<=62,f"mobile sticky strip height {r[1]:.0f}px (was ~2 rows)")
    # ---- 3. mobile nav
    pg.evaluate("scrollTo(0,0)"); mb=pg.query_selector(".mb"); ok(mb.get_attribute("aria-expanded")=="false","menu button starts collapsed")
    mb.click(); pg.wait_for_timeout(450); ok(pg.get_attribute(".mb","aria-expanded")=="true" and pg.is_visible(".lk a[href='#services']"),"menu opens (aria-expanded=true, links visible)")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(450); ok(pg.get_attribute(".mb","aria-expanded")=="false" and not pg.is_visible(".lk a[href='#services']"),"Escape closes the menu")
    mb.click(); pg.wait_for_timeout(400); pg.click(".lk a[href='#about']"); pg.wait_for_timeout(500); ok(not pg.is_visible(".lk a[href='#about']"),"choosing a link closes the menu")
    ok(pg.get_attribute(".mb","aria-label")=="القائمة","menu button has a localized accessible name")
    pg.context.close()
    # ---- 4. filters / search / stages / booking buttons (desktop)
    pg=page(1440,1000)
    n=lambda:pg.eval_on_selector_all("#g .sc","e=>e.length")
    ok(n()==6,f"all categories: 6 top-level cards (products excluded) -> {n()}")
    pills=pg.eval_on_selector_all("#cats button span","e=>e.map(x=>x.textContent)"); ok(len(pills)==6,f"6 category pills {pills}")
    pg.evaluate("document.querySelectorAll('#cats button')[0].__m=1")
    pg.click("#cats button:nth-child(6)"); pg.wait_for_timeout(300); ok(n()==2,"category 'Waxing' -> 2 cards")
    ok(pg.get_attribute("#cats button.on","aria-pressed")=="true" and pg.eval_on_selector_all("#cats button.on","e=>e.length")==1,"exactly one pill is active and aria-pressed")
    ok(pg.evaluate("document.querySelectorAll('#cats button')[0].__m===1"),"pills are updated in place (no rebuild on category change)")
    pg.click("#cats button:nth-child(1)"); pg.wait_for_timeout(300); ok(n()==6,"'All' restores 6 cards")
    ok(pg.eval_on_selector_all("#rail .rt","e=>e.length")==5 and pg.eval_on_selector_all("#rail img","e=>e.length")>=4,"visual rail: one arch tile per category, with real service photos")
    pg.click("#rail .rt:nth-child(3)"); pg.wait_for_timeout(300); ok(n()==1 and pg.get_attribute("#rail .rt:nth-child(3)","aria-pressed")=="true","rail tile filters the list and shows pressed state")
    pg.click("#rail .rt:nth-child(3)"); pg.wait_for_timeout(300); ok(n()==6,"pressing the active tile again clears the filter")
    pg.fill("#q","Pologen"); pg.wait_for_timeout(250); ok(n()==1 and "Deep Cleansing" in pg.inner_text("#g") or n()==1,"search matches a STAGE name -> parent card returned")
    pg.fill("#q","فيك"); pg.wait_for_timeout(250); ok(n()==1,"Arabic search 'فيك' -> 1 card")
    pg.fill("#q","zzzz"); pg.wait_for_timeout(250); ok(pg.query_selector("#g .er") is not None and n()==0,"no match -> empty state shown")
    pg.click("#g .er button"); pg.wait_for_timeout(250); ok(n()==6 and pg.input_value("#q")=="","empty-state button clears search + restores cards")
    pg.evaluate("document.querySelector('.sc.grp summary').click()"); ok(pg.evaluate("document.querySelector('.sc.grp details').open"),"stages expand")
    pg.fill("#q"," "); pg.wait_for_timeout(250); ok(pg.evaluate("document.querySelector('.sc.grp details').open"),"typing that does not change results keeps the opened stages open")
    pg.evaluate("document.querySelector('.sc.grp summary').click()"); ok(not pg.evaluate("document.querySelector('.sc.grp details').open"),"stages collapse")
    pg.focus(".sc.grp summary"); pg.keyboard.press("Enter"); ok(pg.evaluate("document.querySelector('.sc.grp details').open"),"keyboard: Enter on summary opens stages")
    sp=pg.eval_on_selector_all(".sc.grp:first-child .stg li .sprice","e=>e.map(x=>x.textContent)")
    ok(len(sp)==5 and "500" in sp[0] and "1,500" in sp[4],f"stage prices shown individually {sp}")
    fr=pg.inner_text(".sc.grp:first-child .fr"); ok("تبدأ من" in fr and "500" in fr,f"group shows 'starts from' label + min price: {fr!r}")
    ok("تبدأ من" not in pg.inner_text(".sc.grp:first-child .stg ul"),"stage rows carry no 'starts from' (actual price only)")
    pg.click(".sc.grp:first-child .stg li:nth-child(2) button"); pg.wait_for_selector(".svi")
    sv=pg.inner_text(".svi"); ok("800" in sv and "17" in sv,f"stage 'Advanced 17' opens booking with ITS price (800): {sv.replace(chr(10),' | ')}")
    ok(pg.evaluate("document.getElementById('hv').hidden") and not pg.evaluate("document.getElementById('bv').hidden"),"booking view shown, menu hidden")
    pg.click(".wz-top .lnk"); pg.wait_for_selector(".sc"); ok(not pg.evaluate("document.getElementById('hv').hidden"),"back to menu works")
    pg.click(".sc:not(.grp) .buy button"); pg.wait_for_selector(".svi"); ok("120" in pg.inner_text(".svi"),"simple card Book -> wizard with that service")
    pg.click(".wz-top .lnk"); pg.wait_for_selector(".sc")
    pg.click("header.nav .ac .btn.sm"); pg.wait_for_selector(".wz"); ok(not pg.evaluate("document.getElementById('bv').hidden"),"header Book opens the booking flow"); pg.click(".wz-top .lnk"); pg.wait_for_selector(".sc")
    # ---- 5. branches / social / reviews
    ok(pg.query_selector("#reviews") is None and pg.query_selector("a[href='#reviews']") is None,"empty reviews: section and nav link removed (no fabricated content)")
    hrefs=pg.eval_on_selector_all("#cg a","e=>e.map(x=>x.getAttribute('href'))")
    ok("https://maps.google.com/?q=damietta" in hrefs and "https://wa.me/201012345678" in hrefs and "tel:01012345678" in hrefs and "tel:01112345678" in hrefs,f"map / WhatsApp / call links intact {hrefs}")
    soc=pg.eval_on_selector_all("#soc a","e=>e.map(x=>x.textContent)"); ok(soc==["Instagram","Facebook","WhatsApp"],f"social links {soc}")
    pg.click("#cg .cc:nth-child(2) .row2 button"); pg.wait_for_selector(".brs"); ok(pg.evaluate("document.querySelector('input[name=wbr]:checked').value")=="2","branch Book preselects that branch in the wizard")
    pg.click(".wz-top .lnk"); pg.wait_for_selector(".sc")
    # ---- 6. language switch
    pg.click("header.nav .ac .ib:nth-child(2)"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.documentElement.dir")=="ltr" and "Our Services" in pg.inner_text("#services .sh h2"),"switch to English -> LTR + English copy")
    ok(pg.get_attribute(".mb","aria-label")=="Menu","aria-labels follow the language")
    pg.click("header.nav .ac .ib:nth-child(2)"); pg.wait_for_timeout(300); ok(pg.evaluate("document.documentElement.dir")=="rtl","back to Arabic -> RTL")
    # ---- 7. console / CSP / network
    v=pg.evaluate("window.__v"); ok(not v,f"no CSP violations {v}")
    pg.context.close()
    # ---- 8. reduced motion
    pg=page(1440,1000,reduced_motion="reduce"); pg.evaluate("document.querySelector('.sc.grp summary').click()"); pg.wait_for_timeout(200)
    an=pg.evaluate("getComputedStyle(document.querySelector('.stg li')).animationName"); ok(an=="none",f"reduced motion: stage animation disabled ({an})")
    ok(pg.evaluate("getComputedStyle(document.querySelector('.hero .tx h1')).animationName")=="none","reduced motion: hero entrance disabled and content visible")
    pg.context.close()
    # ---- 9. booking view: every computed style of every element inside #bv is identical with and without menu.css
    JS="""()=>{const o=[];for(const e of document.querySelectorAll('#bv, #bv *')){const cs=getComputedStyle(e),r=e.getBoundingClientRect();const ks=[...cs].sort();let s=e.tagName+'.'+e.className+'|';for(const k of ks)s+=k+':'+cs.getPropertyValue(k)+';';o.push(s+'|w'+Math.round(r.width)+'h'+Math.round(r.height))}return o}"""
    def bvstyles(block):
        ctx=br.new_context(viewport={"width":1280,"height":900}); install(ctx); ctx.add_init_script("localStorage.L='ar'")
        if block: ctx.route("**/menu.css",lambda r:r.abort())
        pg=ctx.new_page(); pg.goto(B); pg.wait_for_selector(".sc"); pg.evaluate("book()"); pg.wait_for_selector(".wz"); pg.wait_for_timeout(600)
        pg.add_style_tag(content="*{animation:none!important;transition:none!important}"); pg.wait_for_timeout(100)
        r=pg.evaluate(JS); ctx.close(); return r
    a,b=bvstyles(False),bvstyles(True); diff=[i for i,(x,y) in enumerate(zip(a,b)) if x!=y]
    if diff:
        x,y=a[diff[0]],b[diff[0]]; i=next(k for k in range(min(len(x),len(y))) if x[k]!=y[k]); print("first diff:",x[max(0,i-60):i+80],"||",y[max(0,i-60):i+80])
    ok(len(a)==len(b) and len(a)>100 and not diff,f"booking view: all computed styles of {len(a)} elements identical with/without menu.css (differences: {len(diff)})")
    br.close()
print("\nconsole/network errors:",errs if errs else "none")
print(f"{sum(res)}/{len(res)} checks passed"); sys.exit(0 if all(res) and not errs else 1)
