import json,datetime
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; H={"origin":B,"content-type":"application/json"}
errs=[]; res=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
today=datetime.datetime.now().strftime("%Y-%m-%d")
with sync_playwright() as p:
    br=p.chromium.launch()
    def newpage():
        ctx=br.new_context(locale="en-US",viewport={"width":1280,"height":900}); pg=ctx.new_page(); pg.set_default_timeout(6000)
        pg.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+' '+(e.blockedURI||'')))")
        pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)))
        pg.on("dialog",lambda d:d.accept())
        return ctx,pg
    ctx,pg=newpage()
    pg.request.post(B+"/api/setup",headers=H,data=json.dumps({"token":"tok-123","username":"admin","password":"Passw0rd!!x","name":"Boss"}))
    pg.goto(B+"/admin"); pg.fill("#u","admin"); pg.fill("#p","Passw0rd!!x"); pg.keyboard.press("Enter"); pg.wait_for_selector("[data-click=a3]")
    pub=pg.request.get(B+"/api/public").json(); b1=pub["branches"][0]["id"]
    pg.request.post(B+"/api/users",headers=H,data=json.dumps({"username":"cash1","name":"Cashier","password":"longpassword1","role":"cashier","branch_id":b1,"active":1}))
    # staff tab: no staff yet -> warning, then add one through the modal with the branch select
    pg.click("[data-click=a3][data-a='[\"staff\"]']"); pg.wait_for_timeout(300)
    ok("الحجز الإلكتروني متوقف" in pg.inner_text("body"),"admin: staff tab warns when a branch has no staff")
    pg.click("[data-click=a19]"); pg.wait_for_timeout(250)
    ok(pg.query_selector("#sfb") is not None,"admin: staff modal has a branch select")
    pg.fill("#sfn","Mona"); pg.select_option("#sfb",str(b1)); pg.click("[data-click=skp][data-a='[\"gen\"]']"); pg.click("[data-click=a1]"); pg.wait_for_timeout(500)
    ok("Mona" in pg.inner_text("body") and "بدون فرع" not in pg.inner_text("body"),"admin: staff saved with branch")
    # settings: no delete-branch button, rename still there
    pg.click("[data-click=a3][data-a='[\"settings\"]']"); pg.wait_for_timeout(300)
    ok(pg.query_selector("[data-click=a44]") is None,"admin: delete-branch button is gone")
    ok(pg.query_selector("[data-click=a36]") is not None,"admin: branch save/rename still there")
    r=pg.request.delete(B+"/api/branches?id=%s"%b1,headers=H); ok(r.status==403,"api: delete branch -> 403")
    # booking for today (manual) so the cashier can collect it
    sv=[s for s in pub["services"] if s["cat"]!="product"][0]
    r=pg.request.post(B+"/api/bookings/manual",headers=H,data=json.dumps({"branch_id":b1,"service_id":sv["id"],"date":today,"time":"20:00","name":"Sara Test","phone":"01012345678"}))
    ok(r.status==200,"manual booking today (%s %s)"%(r.status,r.text()[:80]))
    ctx.close()
    # ---- cashier
    ctx,pg=newpage(); pg.goto(B+"/cashier"); pg.fill("#u","cash1"); pg.fill("#p","longpassword1"); pg.keyboard.press("Enter"); pg.wait_for_selector("[data-click=c9]")
    ok(not pg.is_visible("#dv") and not pg.is_visible("#dt"),"cashier: discount controls hidden")
    ok("Mona" in pg.inner_html("#sf"),"cashier: staff dropdown lists own-branch staff")
    pg.click("[data-click=c3]"); pg.wait_for_timeout(500)
    ok(pg.query_selector("[data-click=c19]") is not None,"cashier: bookings list shows a collect-payment button")
    opts=pg.eval_on_selector_all("[data-change=c18] option","o=>o.map(e=>e.value)"); ok("done" not in opts and "cancelled" not in opts,"cashier: no done/cancelled option by hand %s"%opts)
    pg.click("[data-click=c19]"); pg.wait_for_timeout(300)
    ok(pg.query_selector("[data-click=c20]") is not None and "Sara Test" in pg.inner_text("#items"),"cashier: cart filled from booking, banner shows customer")
    pg.click("[data-click=c9]"); pg.wait_for_timeout(700)
    ok(pg.query_selector(".modal[data-click=g1]") is not None,"cashier: paid, receipt modal")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    st=pg.evaluate("fetch('/api/bookings').then(r=>r.json()).then(j=>j.map(x=>x.status))"); ok(st==["done"],"booking is done after payment %s"%st)
    pg.click("[data-click=c3]"); pg.wait_for_timeout(500)
    ok(pg.query_selector("[data-click=c19]") is None,"cashier: no collect button for an already paid booking")
    r=pg.evaluate("fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:[{id:%d,qty:1}],method:'cash',discount:{type:'pct',value:100}})}).then(r=>r.status)"%sv["id"]); ok(r==403,"cashier API: discount -> 403 (%s)"%r)
    v=pg.evaluate("window.__v"); ok(not v,"no CSP violations %s"%v)
    ctx.close()
    br.close()
bad=[e for e in errs if "403" not in e]
ok(not bad,"no JS/console errors %s"%bad[:4])
print("TOTAL",sum(res),"/",len(res))
