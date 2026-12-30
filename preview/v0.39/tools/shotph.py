import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[];pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('http://localhost:8765/index.html#race');await pg.wait_for_timeout(2000)
        await pg.click('#bRace');await pg.wait_for_timeout(4500)
        await pg.keyboard.down('KeyW');await pg.wait_for_timeout(2500)
        await pg.keyboard.down('KeyV');await pg.keyboard.down('KeyR');await pg.wait_for_timeout(500)
        await pg.screenshot(path='./p1.png')
        await pg.keyboard.up('KeyV');await pg.wait_for_timeout(300);await pg.screenshot(path='./p2.png')
        await pg.keyboard.up('KeyR');await pg.wait_for_timeout(6000);await pg.screenshot(path='./p3.png')
        print('\n'.join(errs) or 'no errors');await b.close()
asyncio.run(main())
