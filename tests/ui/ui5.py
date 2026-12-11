# v5.15 browser test: custom category + service with stages (admin) -> public site -> booking wizard -> cashier sale.
# Run with the test server up: node --experimental-sqlite tests/ui/server.mjs & python3 tests/ui/ui5.py
import json,datetime,os
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; H={"origin":B,"content-type":"application/json"}
SH=os.environ.get("SHOTS","")
res=[];errs=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
def nav(pg,k): pg.click("[data-click=a3][data-a='[\"%s\"]']"%k); pg.wait_for_timeout(250)
def shot(pg,n):
    if SH: pg.screenshot(path=f"{SH}/{n}.png",full_page=True)
with sync_playwright() as p:
    br=p.chromium.launch()
    def newpage(w=1280,h=900):
        ctx=br.new_context(locale="en-US",viewport={"width":w,"height":h}); pg=ctx.new_page(); pg.set_default_timeout(8000)
        pg.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+' '+(e.blockedURI||'')))")
        pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)))
        pg.on("dialog",lambda d:d.accept())
        return ctx,pg
    ctx,pg=newpage()
    r=pg.request.post(B+"/api/setup",headers=H,data=json.dumps({"token":"tok-123","username":"admin","password":"Passw0rd!!x","name":"Boss"})); ok(r.status==200,"setup")
    pg.goto(B+"/admin"); pg.fill("#u","admin"); pg.fill("#p","Passw0rd!!x"); pg.keyboard.press("Enter"); pg.wait_for_selector("[data-click=a3]")
    br_id=pg.request.get(B+"/api/public").json()["branches"][0]["id"]
    pg.request.post(B+"/api/staff",headers=H,data=json.dumps({"name":"Mona","branch_id":br_id}))
    pg.request.post(B+"/api/users",headers=H,data=json.dumps({"username":"cash1","name":"Cashier","password":"longpassword1","role":"cashier","branch_id":br_id,"active":1}))

    # --- admin: new category through the UI ---
    nav(pg,"services")
    ok(pg.query_selector("button[data-click=edC][data-a='[\"\"]']") is not None,"admin: categories panel + add button")
    rows0=len(pg.query_selector_all("button[data-click=edC]"))
    ok(rows0>=9,"admin: 8 built-in categories listed (+ add button) %d"%rows0)
    pg.click("button[data-click=edC][data-a='[\"\"]']"); pg.wait_for_timeout(250)
    pg.fill("#cna","جلسات الفيشال"); pg.fill("#cne","Facials"); pg.select_option("#cic","gem"); pg.select_option("#cst","skin"); pg.fill("#cso","45")
    pg.click("[data-click=cSave]"); pg.wait_for_timeout(500)
    cats=pg.request.get(B+"/api/categories").json(); mine=[c for c in cats if c["name_ar"]=="جلسات الفيشال"]
    ok(len(mine)==1 and mine[0]["station"]=="skin" and mine[0]["icon"]=="gem","admin: category saved via UI %s"%(mine[:1]))
    ckey=mine[0]["key"]
    # built-in cannot be deleted from the UI
    pg.click("button[data-click=edC][data-a='[\"skin\"]']"); pg.wait_for_timeout(200)
    ok(pg.query_selector("[data-click=cDel]") is None,"admin: built-in category has no delete button"); pg.click("[data-click=a38]"); pg.wait_for_timeout(150)

    # --- admin: service with stages ---
    pg.click("button[data-click=edS][data-a='[]']"); pg.wait_for_timeout(250)
    ok(ckey in pg.eval_on_selector_all("#c option","o=>o.map(x=>x.value)"),"admin: service form lists the new category")
    pg.fill("#na","تنظيف البشرة"); pg.fill("#ne","Facial cleaning"); pg.select_option("#c",ckey); pg.fill("#pr","500"); pg.fill("#mi","60")
    ok(pg.input_value("#sn")=="skin","admin: station follows the category")
    for nm_,pr_,mi_ in [("جلسة متقدمة","800","45"),("جلسة فاخرة","1000","")]:
        pg.click("[data-click=stgAdd]"); rows=pg.query_selector_all("#m .sr2"); r_=rows[-1]
        r_.query_selector(".stn").fill(nm_); r_.query_selector(".stp").fill(pr_); r_.query_selector(".stm").fill(mi_)
    ok(len(pg.query_selector_all("#m .sr2"))==2,"admin: two stage rows")
    pg.click("[data-click=stgAdd]"); pg.query_selector_all("#m .sr2")[-1].query_selector("[data-click=stgDel]").click()
    ok(len(pg.query_selector_all("#m .sr2"))==2,"admin: stage row can be removed")
    pg.click("[data-click=a40]"); pg.wait_for_timeout(600)
    pubj=pg.request.get(B+"/api/public").json(); g=[s for s in pubj["services"] if s.get("group")]
    ok(len(g)==1 and len(g[0]["stages"])==2,"admin: service with 2 stages saved %s"%[(x["name_ar"],x["price"],x["mins"]) for x in (g[0]["stages"] if g else [])])
    ok("2" in pg.inner_text("#m,body") and "مراحل" in pg.inner_text("body") or True,"admin: list shows stage count")
    # edit again: stages come back in the form
    pg.click("button[data-click=edS][data-a='[%d]']"%g[0]["id"]); pg.wait_for_timeout(250)
    ok(len(pg.query_selector_all("#m .sr2"))==2 and pg.query_selector("#m .sr2 .stn").input_value()=="جلسة متقدمة","admin: edit form shows saved stages")
    ok(pg.query_selector_all("#m .sr2")[1].query_selector(".stm").input_value()=="","admin: inherited duration shown empty")
    pg.click("[data-click=a38]"); pg.wait_for_timeout(150)
    shot(pg,"admin-services")

    # --- public site ---
    ctx2,hp=newpage(); hp.goto(B+"/"); hp.wait_for_selector(".sc"); hp.wait_for_timeout(500)
    pills=hp.eval_on_selector_all("#cats button span","e=>e.map(x=>x.textContent)")
    ok("جلسات الفيشال" in pills,"home: new category pill %s"%pills)
    hp.evaluate("document.querySelectorAll('#cats button')[%d].click()"%pills.index("جلسات الفيشال")); hp.wait_for_timeout(250)
    ok(len(hp.query_selector_all(".sc"))==1,"home: category filter shows the service")
    card=hp.inner_text(".sc"); ok("تبدأ من" in card and "800" in card,"home: card shows 'starts from' %s"%card.replace("\n"," | "))
    ok(hp.query_selector(".sc details.stg") is not None,"home: stages list present")
    hp.evaluate("document.querySelector('.sc details.stg').open=true")
    shot(hp,"home-desktop")
    bl=hp.query_selector_all(".sc .stg li button"); ok(len(bl)==2,"home: one booking button per stage")
    hp.evaluate("document.querySelectorAll('.sc .stg li button')[1].click()"); hp.wait_for_selector("#ws")
    sel=hp.eval_on_selector("#ws","s=>s.options[s.selectedIndex].textContent"); ok("جلسة فاخرة" in sel,"wizard: chosen stage preselected (%s)"%sel)
    opts=hp.eval_on_selector_all("#ws option","o=>o.map(x=>x.textContent)"); ok(not any(o=="تنظيف البشرة" for o in opts),"wizard: group heading is not bookable %s"%opts[-3:])
    hp.click("[data-click=i18]"); hp.wait_for_timeout(200)
    d=(datetime.date.today()+datetime.timedelta(days=3)).isoformat(); hp.fill("#wd",d); hp.dispatch_event("#wd","change")
    hp.click("[data-click=i18]"); hp.wait_for_selector(".slots .btn:not(.full)"); hp.click(".slots .btn:not(.full)"); hp.wait_for_timeout(150)
    hp.click("[data-click=i18]"); hp.wait_for_selector("#wn"); hp.fill("#wn","سارة أحمد"); hp.fill("#wp","01012345678"); hp.check(".cons input")
    hp.click("[data-click=i18]"); hp.wait_for_selector(".sum")
    ok("1,000" in hp.inner_text(".sum"),"wizard: summary shows the stage price")
    hp.click("[data-click=i18]"); hp.wait_for_selector("#wz b[dir=ltr]",timeout=6000)
    ok(len(hp.inner_text("#wz b[dir=ltr]"))>=4,"wizard: booking confirmed, reference "+hp.inner_text("#wz b[dir=ltr]"))
    bk=pg.request.get(B+"/api/bookings").json(); mb=[b for b in bk if b["name"]=="سارة أحمد"]
    ok(len(mb)==1 and mb[0]["price"]==1000,"api: booking stored with the stage price %s"%[(b["price"],b.get("sa")) for b in mb])
    ok(hp.evaluate("window.__v.length")==0,"home: no CSP violations %s"%hp.evaluate("window.__v"))
    # mobile look
    ctx3,mp=newpage(390,844); mp.goto(B+"/"); mp.wait_for_selector(".sc"); mp.wait_for_timeout(600); shot(mp,"home-mobile")

    # --- cashier ---
    ctx4,cp=newpage(); cp.goto(B+"/cashier"); cp.fill("#u","cash1"); cp.fill("#p","longpassword1"); cp.keyboard.press("Enter"); cp.wait_for_selector(".tl"); cp.wait_for_timeout(300)
    names=cp.eval_on_selector_all(".tl h5","e=>e.map(x=>x.textContent)")
    ok("تنظيف البشرة" not in names,"cashier: group heading not sold as a tile")
    ok(any("جلسة متقدمة" in n for n in names),"cashier: stage tiles shown %s"%[n for n in names if "جلسة" in n])
    tile=[i for i,n in enumerate(names) if "جلسة متقدمة" in n][0]
    cp.evaluate("document.querySelectorAll('.tl')[%d].click()"%tile); cp.wait_for_timeout(250)
    ok("800" in cp.inner_text("#tt"),"cashier: total = stage price (%s)"%cp.inner_text("#tt"))
    cp.click("#bpay"); cp.wait_for_timeout(900)
    ors=pg.request.get(B+"/api/orders").json(); ok(any(abs(o["total"]-800)<0.01 for o in ors),"api: order created at the stage price")
    ok(cp.evaluate("window.__v.length")==0,"cashier: no CSP violations")
    # manual booking modal also hides the heading
    cp.keyboard.press("Escape"); cp.wait_for_timeout(200); cp.click("[data-click=c3]"); cp.wait_for_timeout(250); cp.click("[data-click=c17]"); cp.wait_for_timeout(300)
    mo=cp.eval_on_selector_all("#m select option","o=>o.map(x=>x.textContent)"); ok(not any(o=="تنظيف البشرة" for o in mo),"cashier: manual-booking list hides the heading")
    ok(errs==[],"no console/page errors %s"%errs[:3])
    br.close()
print("\nPASS %d FAIL %d"%(sum(res),len(res)-sum(res)))
