import json,sys,datetime
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; H={"origin":B,"content-type":"application/json"}
res=[];errs=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
day=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=2,days=3)).strftime("%Y-%m-%d")
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(locale="en-US",viewport={"width":1280,"height":900}); pg=ctx.new_page(); pg.set_default_timeout(6000)
    pg.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective))")
    pg.on("console",lambda m:errs.append(m.text) if m.type=="error" and "Content Security" not in m.text and "Refused" not in m.text else None)
    pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)))
    adm=br.new_context(); ap=adm.new_page()
    r=ap.request.post(B+"/api/setup",headers=H,data=json.dumps({"token":"tok-123","username":"admin","password":"Passw0rd!!x","name":"Boss"})); ok(r.status==200,"setup")
    ok(ap.request.post(B+"/api/login",headers=H,data=json.dumps({"username":"admin","password":"Passw0rd!!x"})).status==200,"admin api login")
    for b in (1,2): ok(ap.request.post(B+"/api/staff",headers=H,data=json.dumps({"name":"Staff%d"%b,"comm":0,"branch_id":b})).status==200,"staff for branch %d (capacity = staff count)"%b)
    # ---- negative control: CSP must block inline script + inline handler
    pg.goto(B+"/"); pg.wait_for_selector("[data-click=i5] >> visible=true")
    pg.evaluate("const s=document.createElement('script');s.textContent='window.__x=1';document.head.appendChild(s)"); pg.wait_for_timeout(150)
    ok(pg.evaluate("window.__x")is None,"CSP blocks an injected inline <script>")
    pg.evaluate("document.body.insertAdjacentHTML('beforeend','<button id=evil onclick=\"window.__y=1\">x</button>')"); pg.click("#evil"); pg.wait_for_timeout(150)
    ok(pg.evaluate("window.__y")is None,"CSP blocks an injected inline onclick")
    ok("script-src-elem" in pg.evaluate("window.__v") or "script-src" in pg.evaluate("window.__v"),"violations were reported: %s"%pg.evaluate("window.__v"))
    # ---- full public booking through the wizard
    pg.goto(B+"/"); pg.wait_for_selector("[data-click=i5] >> visible=true"); pg.click("[data-click=i5] >> visible=true"); pg.wait_for_timeout(300)
    sel=pg.query_selector("select[data-change=i10]"); ok(sel is not None,"wizard step1: service select")
    opts=pg.eval_on_selector("select[data-change=i10]","s=>[...s.options].map(o=>o.value).filter(Boolean)"); print("services:",len(opts))
    pg.select_option("select[data-change=i10]",opts[0]); 
    bsel=pg.query_selector("select[data-change=i11]")
    if bsel: pg.select_option("select[data-change=i11]",index=0)
    pg.click("[data-click=i18]"); pg.wait_for_timeout(250)
    pg.fill("input[data-change=i12]",day); pg.dispatch_event("input[data-change=i12]","change")
    pg.click("[data-click=i18]"); pg.wait_for_timeout(500)
    slot=pg.query_selector("[data-click=i13]:not([disabled])"); ok(slot is not None,"wizard step3: slots rendered")
    slot.click(); pg.wait_for_timeout(200)
    pg.click("[data-click=i18]"); pg.wait_for_timeout(300)
    pg.fill("[data-input=i14]","Salma Ahmed"); pg.fill("[data-input=i15]","01012345678"); pg.check("[data-change=i16]")
    pg.click("[data-click=i18]"); pg.wait_for_timeout(300)
    pg.click("[data-click=i18]"); pg.wait_for_timeout(1200)
    bk=ap.request.get(B+"/api/bookings?limit=50").json()
    ok(len(bk)==1 and bk[0]["date"]==day and bk[0]["name"]=="Salma Ahmed","booking stored from the wizard: %s"%[(b["date"],b["time"],b["name"]) for b in bk])
    ok(not [e for e in errs],"no console errors "+str(errs[:3]))
    br.close()
print("PASS",sum(res),"FAIL",res.count(False)); sys.exit(0 if all(res) else 1)
