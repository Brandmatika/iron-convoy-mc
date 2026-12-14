import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1920,'height':1080})
        errs=[];pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html#bench');await pg.wait_for_timeout(2500)
        await pg.click('#bNew');await pg.keyboard.down('KeyW');await pg.wait_for_timeout(5000);await pg.keyboard.up('KeyW')
        await pg.wait_for_timeout(2500)
        print(json.dumps(await pg.evaluate('window.DBG')));await pg.screenshot(path='./bench.png')
        print(errs or 'no errors');await b.close()
asyncio.run(main())
