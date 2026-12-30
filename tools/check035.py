# 0.35: прогон в Chrome — город ночью и днём, #race, #bench, #mountain: загрузка, старт, W 5 с, F3, ошибки консоли, снимок c_<режим>.png.
# Нужен сервер: python3 -m http.server 8765 и test.html (index.html с локальным Three r186). Запуск: python3 tools/check035.py [city_night,city_day,race,bench,mountain]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
MODES=[('city_night','',None,'bNew'),('city_day','',.5,'bNew'),('race','#race',None,'bRace'),('bench','#bench',None,'bNew'),('mountain','#mountain',None,'bMountain')]
sel=sys.argv[1].split(',') if len(sys.argv)>1 else [m[0] for m in MODES]
async def run(p,name,h,u,btn):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':1280,'height':720});errs=[]
    pg.on('console',lambda m: errs.append(m.type+': '+m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)[:300]))
    pg.on('response',lambda r: errs.append('HTTP%d %s'%(r.status,r.url)) if r.status>=400 and 'favicon' not in r.url else None)
    await pg.goto('http://localhost:8765/test.html'+h)
    t=0
    while t<240:
        ok=await pg.evaluate("()=>!!window.__G && !document.getElementById('%s').disabled && getComputedStyle(document.getElementById('%s')).display!=='none'"%(btn,btn))
        if ok:break
        await pg.wait_for_timeout(2000);t+=2
    await pg.wait_for_timeout(1500)
    await pg.click('#'+btn)
    await pg.wait_for_timeout(1500)
    if u is not None: await pg.evaluate("u=>{__G.DN.u=u}",u)
    await pg.keyboard.press('F3')
    await pg.keyboard.down('KeyW');await pg.wait_for_timeout(5000);await pg.keyboard.up('KeyW')
    await pg.wait_for_timeout(2500)
    info=await pg.evaluate("()=>{const r=__G.renderer.info.render;const d=document.getElementById('dbg');return {calls:r.calls,tris:r.triangles,dbg:d?d.textContent:'',status:__G.renderStatus?__G.renderStatus():null,u:__G.DN.u}}")
    await pg.screenshot(path=f'c_{name}.png')
    print(name,'load %ds'%t,json.dumps(info,ensure_ascii=False)[:700]);print('  errors:',errs[:8] or 'нет',flush=True)
    await b.close()
async def main():
    async with async_playwright() as p:
        for m in MODES:
            if m[0] in sel: await run(p,*m)
asyncio.run(main())
