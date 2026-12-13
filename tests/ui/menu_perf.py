# Rough lab measurement (NOT Lighthouse): Chromium, 4x CPU slowdown, ~Slow-4G network, 5 runs, median. Fixture API data.
import sys,json,statistics as st
from playwright.sync_api import sync_playwright
from menu_fixture import install
JS="""()=>new Promise(r=>{let lcp=0,cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)cls+=e.value}).observe({type:'layout-shift',buffered:true});
setTimeout(()=>{const n=performance.getEntriesByType('navigation')[0],rs=performance.getEntriesByType('resource');
r({lcp:Math.round(lcp),cls:+cls.toFixed(4),imgs:rs.filter(x=>/\\.(webp|jpg|png)/.test(x.name)).length,kb:Math.round(rs.reduce((a,x)=>a+(x.transferSize||0),0)/1024)})},2500)})"""
def run(port,w,h):
    out=[]
    with sync_playwright() as p:
        br=p.chromium.launch()
        for i in range(5):
            ctx=br.new_context(viewport={"width":w,"height":h}); install(ctx); ctx.add_init_script("localStorage.L='ar'")
            pg=ctx.new_page(); c=ctx.new_cdp_session(pg)
            c.send("Network.enable"); c.send("Network.emulateNetworkConditions",{"offline":False,"latency":150,"downloadThroughput":200000,"uploadThroughput":94000})
            c.send("Emulation.setCPUThrottlingRate",{"rate":4})
            pg.goto(f"http://localhost:{port}/"); pg.wait_for_selector(".sc",timeout=60000)
            out.append(pg.evaluate(JS)); ctx.close()
        br.close()
    return {k:statistics(out,k) for k in out[0]}
def statistics(o,k): return st.median([x[k] for x in o])
for name,port in (("before",8800),("after",8799)):
    for vp in ((1440,1000),(390,844)):
        print(name,vp,run(port,*vp),flush=True)
