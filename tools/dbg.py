import asyncio,sys
from playwright.async_api import async_playwright
JS=sys.argv[1] if len(sys.argv)>1 else ''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console',lambda m: errs.append(m.type+': '+m.text) if m.type in('error','warning') else None)
        pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('http://localhost:8765/index.html'+(sys.argv[2] if len(sys.argv)>2 else ''))
        await pg.wait_for_timeout(2500)
        await pg.click('#bNew')
        await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(2500); await pg.keyboard.up('KeyW')
        await pg.wait_for_timeout(500)
        for i,step in enumerate(JS.split('||')):
            if step.strip():
                r=await pg.evaluate(step)
                if isinstance(r,str) and r.startswith('data:image'):
                    import base64;open(f'./r{i}.jpg','wb').write(base64.b64decode(r.split(',')[1]))
                elif r is not None: print(r)
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'./d{i}.png')
        print('\n'.join(errs[:20]) or 'no errors')
        await b.close()
asyncio.run(main())
