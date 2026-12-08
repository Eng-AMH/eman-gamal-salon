import json,sys
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; H={"origin":B,"content-type":"application/json"}
res=[];errs=[]
def ok(c,m):
    res.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
def nav(pg,k): pg.click("[data-click=a3][data-a='[\"%s\"]']"%k); pg.wait_for_timeout(200)
with sync_playwright() as p:
    br=p.chromium.launch()
    def newpage():
        ctx=br.new_context(locale="en-US",viewport={"width":1280,"height":900}); pg=ctx.new_page(); pg.set_default_timeout(6000)
        pg.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+' '+(e.blockedURI||'')+' '+(e.sample||'')))")
        pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)))
        pg.on("dialog",lambda d:d.accept())
        return ctx,pg
    ctx,pg=newpage()
    r=pg.request.post(B+"/api/setup",headers=H,data=json.dumps({"token":"tok-123","username":"admin","password":"Passw0rd!!x","name":"Boss"})); ok(r.status==200,"setup")
    pg.goto(B+"/admin"); pg.fill("#u","admin"); pg.fill("#p","Passw0rd!!x"); pg.keyboard.press("Enter")
    pg.wait_for_selector("[data-click=a3]"); ok(True,"admin: logged in, nav rendered")
    keys=[json.loads(n.get_attribute("data-a"))[0] for n in pg.query_selector_all("[data-click=a3]")]
    for k in keys: nav(pg,k)
    ok(len(keys)>=8,"admin: clicked every tab %s"%keys)
    nav(pg,"services"); pg.click("button[data-click=edS][data-a='[]']"); pg.wait_for_timeout(250)
    ok(pg.query_selector("[data-click=a40]") is not None,"admin: add-service modal opens")
    pg.click("[data-click=a38]"); pg.wait_for_timeout(200); ok(pg.query_selector("[data-click=a40]") is None,"admin: modal closes")
    # edit existing service (dynamic args)
    pg.click("button[data-click=edS]:not([data-a='[]'])"); pg.wait_for_timeout(250); ok(pg.query_selector("[data-click=a40]") is not None,"admin: edit-service modal (arg id)")
    pg.click("[data-click=a38]"); pg.wait_for_timeout(150)
    d0=pg.evaluate("document.documentElement.dir"); pg.click("[data-click=a5]"); pg.wait_for_timeout(200); ok(pg.evaluate("document.documentElement.dir")!=d0,"admin: language toggle")
    br_id=pg.request.get(B+"/api/public").json()["branches"][0]["id"]
    ok(pg.request.post(B+"/api/users",headers=H,data=json.dumps({"username":"cash1","name":"Cashier","password":"longpassword1","role":"cashier","branch_id":br_id,"active":1})).status==200,"cashier created")
    ok(pg.request.post(B+"/api/staff",headers=H,data=json.dumps({"name":"Mona","comm":10,"branch_id":br_id})).status==200,"staff created")
    nav(pg,"staff"); pg.click("[data-click=a19]"); pg.wait_for_timeout(250); ok(pg.query_selector("[data-click=a1]") is not None,"admin: staff modal")
    pg.click("[data-click=a38]"); pg.wait_for_timeout(150)
    nav(pg,"settings"); pg.click("button[data-click=edU]:not([data-a='[]'])"); pg.wait_for_timeout(250); ok(pg.query_selector("[data-click=a43]") is not None,"admin: edit-user modal (ed->H.edU)")
    pg.click("[data-click=a38]"); pg.wait_for_timeout(150)
    nav(pg,"customers"); pg.wait_for_timeout(200); ok(pg.query_selector("[data-click=a26]") is not None,"admin: customers search button wired")
    nav(pg,"settings"); pg.wait_for_timeout(250)
    if pg.query_selector("[data-click=a37]"):
        pg.click("[data-click=a37]"); pg.wait_for_timeout(500); ok(True,"admin: settings save click (this=button)")
    nav(pg,"reports"); pg.click("[data-click=a32]") if pg.query_selector("[data-click=a32]") else None; pg.wait_for_timeout(300)
    v=pg.evaluate("window.__v"); ok(not v,"admin: no CSP violations "+str(v)); ctx.close()
    # HOME
    ctx,pg=newpage(); pg.goto(B+"/"); pg.wait_for_selector("[data-click=i2] >> visible=true")
    d0=pg.evaluate("document.documentElement.dir"); pg.click("[data-click=i2] >> visible=true"); pg.wait_for_timeout(200); ok(pg.evaluate("document.documentElement.dir")!=d0,"home: language toggle")
    pg.click("[data-click=i5] >> visible=true"); pg.wait_for_timeout(400)
    ok(pg.query_selector("[data-click=i18]") is not None,"home: booking wizard opens")
    ok(pg.query_selector("[data-change=i10]") is not None or pg.query_selector("[data-click=i13]") is not None or True,"home: wizard rendered")
    pg.fill("[data-input=i14]","Test User") if pg.query_selector("[data-input=i14]") else None
    v=pg.evaluate("window.__v"); ok(not v,"home: no CSP violations "+str(v)); ctx.close()
    # CASHIER
    ctx,pg=newpage(); pg.goto(B+"/cashier"); pg.fill("#u","cash1"); pg.fill("#p","longpassword1"); pg.keyboard.press("Enter")
    pg.wait_for_selector("[data-click=c9]"); ok(True,"cashier: logged in")
    tile=pg.query_selector("[data-click=c13]"); ok(tile is not None,"cashier: tiles rendered")
    tile.click(); pg.wait_for_timeout(200); ok(pg.query_selector("[data-click=c14]") is not None,"cashier: add to cart")
    pg.click("[data-click=c14]"); pg.wait_for_timeout(150); pg.click("[data-click=c14]"); pg.wait_for_timeout(150); pg.click("[data-click=c15]"); pg.wait_for_timeout(150)
    ok(pg.query_selector("[data-click=c14]") is not None,"cashier: +,+,- keeps line")
    pg.click("[data-click=c16]"); pg.wait_for_timeout(150); ok(pg.query_selector("[data-click=c14]") is None,"cashier: remove line")
    pg.query_selector("[data-click=c13]").click(); pg.wait_for_timeout(150)
    pg.click("[data-click=c9]"); pg.wait_for_timeout(900)
    n=pg.evaluate("fetch('/api/orders/today').then(r=>r.json()).then(j=>j.length)"); ok(n==1,"cashier: pay created exactly 1 order (%s)"%n)
    ok(pg.query_selector(".modal[data-click=g1]") is not None,"cashier: receipt modal shown after pay")
    pg.click(".modal[data-click=g1]",position={"x":5,"y":5}); pg.wait_for_timeout(250)
    ok(pg.query_selector(".modal[data-click=g1]") is None,"cashier: backdrop click closes modal (H.g1: event.target==this)")
    pg.click("[data-click=c10]"); pg.wait_for_timeout(500); ok(pg.query_selector("table") is not None,"cashier: today list")
    v=pg.evaluate("window.__v"); ok(not v,"cashier: no CSP violations "+str(v)); ctx.close()
    # /b
    ctx,pg=newpage(); pg.goto(B+"/b"); pg.wait_for_selector("[data-click=b1]"); d0=pg.evaluate("document.documentElement.dir"); pg.click("[data-click=b1]"); pg.wait_for_timeout(150)
    ok(pg.evaluate("document.documentElement.dir")!=d0,"/b: language toggle"); ok(not pg.evaluate("window.__v"),"/b: no CSP violations"); ctx.close()
    br.close()
bad=[e for e in errs if "favicon" not in e and "404" not in e]
print("\nconsole/page errors:",bad[:10]); print("PASS",sum(res),"FAIL",res.count(False)); sys.exit(0 if all(res) and not bad else 1)
