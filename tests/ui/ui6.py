# v5.18 browser test: cashier gets a WhatsApp "ask to confirm" button on pending bookings (list + new-booking strip).
# Run with a FRESH test server up: node --experimental-sqlite tests/ui/server.mjs & python3 tests/ui/ui6.py
import json,datetime,os,urllib.parse,uuid
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; H={"origin":B,"content-type":"application/json"}
SH=os.environ.get("SHOTS","")
res=[];errs=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
def shot(pg,n):
    if SH: pg.screenshot(path=f"{SH}/{n}.png",full_page=True)
def book(pg,b1,sv,date,time,name,phone):
    return pg.request.post(B+"/api/book",headers=H,data=json.dumps({"branch_id":b1,"service_id":sv,"date":date,"time":time,"name":name,"phone":phone,"consent":True,"client_ref":str(uuid.uuid4())}))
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
    pub=pg.request.get(B+"/api/public").json(); b1=pub["branches"][0]["id"]
    sv=[s for s in pub["services"] if s["cat"]!="product" and not s.get("group")][0]
    pg.request.post(B+"/api/staff",headers=H,data=json.dumps({"name":"Mona","branch_id":b1}))
    pg.request.post(B+"/api/users",headers=H,data=json.dumps({"username":"cash1","name":"Cashier","password":"longpassword1","role":"cashier","branch_id":b1,"active":1}))
    cai=lambda n: (datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=2,days=n)).strftime("%Y-%m-%d")
    # one pending booking exists BEFORE the cashier opens the screen
    r=book(pg,b1,sv["id"],cai(2),"13:00","Old Pending","01011112222"); ok(r.status==200,"public booking (pending) %s %s"%(r.status,r.text()[:60]))
    r=pg.request.post(B+"/api/bookings/manual",headers=H,data=json.dumps({"branch_id":b1,"service_id":sv["id"],"date":cai(2),"time":"16:00","name":"Manual Conf","phone":"01033334444"})); ok(r.status==200,"manual booking (confirmed)")
    ctx.close()

    # ---- cashier
    ctx,cp=newpage(); cp.goto(B+"/cashier"); cp.fill("#u","cash1"); cp.fill("#p","longpassword1"); cp.keyboard.press("Enter"); cp.wait_for_selector("[data-click=c9]"); cp.wait_for_timeout(400)
    ok(cp.is_hidden("#nb"),"cashier: strip hidden at first load (existing bookings are not 'new')")
    cp.click("[data-click=c3]"); cp.wait_for_timeout(500)
    rows=cp.query_selector_all("#bkl .bki"); ok(len(rows)==2,"list has 2 bookings %d"%len(rows))
    wa=cp.query_selector_all("#bkl a.btn.wa"); ok(len(wa)==1,"list: WhatsApp button only on the PENDING booking (%d)"%len(wa))
    href=wa[0].get_attribute("href"); u=urllib.parse.urlparse(href); q=urllib.parse.parse_qs(u.query)
    ok(u.netloc=="wa.me" and u.path=="/201011112222","button opens wa.me/20<customer phone> %s"%u.path)
    msg=q["text"][0]; ok("Old Pending" in msg and cai(2) in msg and "13:00" in msg and "تأكيد" in msg and "تم تأكيد حجزك" not in msg,"message asks the client to confirm (not 'already confirmed'): %s"%msg)
    ok(wa[0].get_attribute("target")=="_blank" and "noopener" in wa[0].get_attribute("rel"),"link opens in a new tab with noopener")
    ok("pd" in (cp.query_selector("#bkl .bki:has(a.btn.wa)").get_attribute("class") or ""),"pending row is highlighted")
    ok(cp.query_selector("#bkl .bki:not(:has(a.btn.wa)) a.btn.wa") is None,"no WhatsApp button on the confirmed row")
    shot(cp,"cashier-list")
    # button colour is the green one (not the gold gradient)
    bg=cp.eval_on_selector("#bkl a.btn.wa","e=>getComputedStyle(e).backgroundColor"); ok(bg=="rgb(15, 123, 65)","button is WhatsApp green %s"%bg)
    # only the cashier confirms: status box -> confirmed, button disappears
    sel=cp.query_selector("#bkl .bki.pd select[data-change=c18]"); sel.select_option("confirmed"); cp.wait_for_timeout(600)
    ok(cp.evaluate("fetch('/api/bookings').then(r=>r.json()).then(j=>j.map(x=>x.status).sort().join())")=="confirmed,confirmed","cashier confirmed it by hand")
    cp.keyboard.press("Escape"); cp.wait_for_timeout(200)

    # ---- a NEW pending booking arrives while the cashier screen is open -> strip + button
    ctx2,pp=newpage(); r=book(pp,b1,sv["id"],cai(3),"15:00","سارة أحمد","01055566777"); ok(r.status==200,"new public booking while cashier is open (%s)"%r.status); ctx2.close()
    cp.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    # poll runs every 45s: trigger it faster by reloading state through the same code path
    cp.evaluate("(async()=>{const p=await api('pending');notifyNew(p.pending);await load();render()})()"); cp.wait_for_timeout(700)
    ok(cp.is_visible("#nb") and "سارة أحمد" in cp.inner_text("#nb"),"strip shows the new booking: %s"%cp.inner_text("#nb").replace("\n"," | "))
    a=cp.query_selector("#nb a.btn.wa"); u=urllib.parse.urlparse(a.get_attribute("href")); ok(u.path=="/201055566777","strip button -> customer's number %s"%u.path)
    ok(cp.is_visible("#nb a.btn.wa"),"WhatsApp button is visible on the strip")
    shot(cp,"cashier-strip")
    # still in the list too
    cp.click("[data-click=c3]"); cp.wait_for_timeout(500); ok(len(cp.query_selector_all("#bkl a.btn.wa"))==1,"new booking also has the button in the list"); cp.keyboard.press("Escape")
    # dismiss
    cp.click("#nb [data-click=nbx]"); cp.wait_for_timeout(200); ok(cp.is_hidden("#nb"),"strip can be dismissed")
    # reload page: nothing is 'new' again
    cp.reload(); cp.wait_for_selector("[data-click=c9]"); cp.wait_for_timeout(400); ok(cp.is_hidden("#nb"),"after reload no strip (bookings already existed)")
    # confirming the booking removes it from the strip
    ctx3,pp=newpage(); book(pp,b1,sv["id"],cai(4),"11:00","Strip Two","01077778888"); ctx3.close()
    cp.evaluate("(async()=>{await load();render()})()"); cp.wait_for_timeout(600); ok(cp.is_visible("#nb"),"second new booking -> strip again")
    # mobile / small width
    cp.set_viewport_size({"width":390,"height":800}); cp.wait_for_timeout(200); shot(cp,"cashier-strip-mobile")
    # (the cashier POS screen itself is a desktop layout and already scrolls sideways on phones; the strip must not add to it)
    w0=cp.evaluate("document.documentElement.scrollWidth"); cp.evaluate("nb.hidden=true"); w1=cp.evaluate("document.documentElement.scrollWidth"); cp.evaluate("nb.hidden=false")
    ok(w0<=w1 and cp.evaluate("(()=>{const n=document.getElementById('nb');return n.scrollWidth<=n.clientWidth+1})()"),"strip fits the 390px width and adds no sideways scroll (%s vs %s)"%(w0,w1))
    # English UI: message is English
    cp.set_viewport_size({"width":1280,"height":900}); cp.click("[data-click=c2]"); cp.wait_for_timeout(300)
    h=cp.get_attribute("#nb a.btn.wa","href"); ok("Shall we confirm" in urllib.parse.unquote(h),"English UI -> English message")
    ok(cp.evaluate("window.__v.length")==0,"no CSP violations %s"%cp.evaluate("window.__v"))
    ok(not errs,"no console/page errors %s"%errs[:3])
    ctx.close()
    br.close()
print("\n%d/%d passed"%(sum(res),len(res))); raise SystemExit(0 if all(res) else 1)
