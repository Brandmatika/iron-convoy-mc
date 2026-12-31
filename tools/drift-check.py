import asyncio
from playwright.async_api import async_playwright
SIM=r"""()=>{const G=__G,p=G.player,dt=1/60;G.DYN.bikes=[p];G.DYN.allies=new Set([p]);G.DYN.cars=[];G.DYN.fixtures=[];p.dynamicHull=true;Object.assign(p,{x:30,z:-120,h:0,vh:0,speed:12,steer:0});let turn=0,dr=0,sp=0,n=0,hit=0;
 for(let i=0;i<360;i++){const h=p.h;if(G.stepPlayerDrive(p,{gas:true,left:true,hand:true},dt))hit++;G.syncBike(p,dt);G.ride7&&G.ride7(p,Math.abs(Math.atan2(Math.sin(p.h-p.vh),Math.cos(p.h-p.vh))),dt);turn+=Math.atan2(Math.sin(p.h-h),Math.cos(p.h-h));if(i>60){dr+=Math.abs(Math.atan2(Math.sin(p.h-p.vh),Math.cos(p.h-p.vh)));sp+=p.speed;n++;}p.x=30;p.z=-120;}
 return 'за 6 с оборотов '+(turn/6.283).toFixed(1)+', угол заноса '+(dr/n*57.3).toFixed(0)+'°, скорость '+(sp/n*3.6).toFixed(0)+' км/ч, следов '+(G.RIDE7?G.RIDE7.count:'-');}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        for u in ['old.test.html','test.html']:
            pg=await b.new_page(viewport={'width':400,'height':260});pg.on('pageerror',lambda e:print('PE',str(e)[:200]))
            await pg.goto('http://localhost:8765/'+u);await pg.wait_for_function('window.__G&&__G.MODELS.seventy2',timeout=60000);await pg.wait_for_timeout(3000);await pg.evaluate("document.getElementById('bNew').click()");await pg.wait_for_timeout(2500);print(u,await pg.evaluate(SIM));await pg.close()
        await b.close()
asyncio.run(main())
