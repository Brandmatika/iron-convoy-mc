# Замер езды числами: торможение, повороты, крен, круг колонной по городу. Нужны локальный сервер на 8765 и test.html (см. AGENTS.md).
import asyncio
from playwright.async_api import async_playwright
SIM=r"""()=>{const G=__G,p=G.player,out=[],W=a=>Math.atan2(Math.sin(a),Math.cos(a)),dt=1/60;
 G.DN.run=false;while(G.club.members.length<9){const o=G.BIKES.find(b=>b!==p&&!G.club.members.some(m=>m.b===b)&&!G.groups?.some?.(g=>g.units?.some(u=>u.b===b)));if(!o)break;G.club.members.push({b:o,grace:0,hp:3,name:'t'});}
 const M=G.club.members;G.DYN.cars=[];G.DYN.peds=[];G.DYN.fixtures=[];
 const put=(x,z,h,v)=>{Object.assign(p,{x,z,h,vh:h,speed:v,steer:0,slip:0,aquaT:0,hp7:h,w7:0,lz:0,inPud:false});p.dynamicHull=true;G.resetTrail(G.club);};
 for(const wet of (G.GRIP?[0,1]:[0])){if(G.GRIP)G.GRIP.wet=wet;const tag=wet?'мокро':'сухо';
  G.DYN.bikes=[p];G.DYN.allies=new Set([p]);
  put(-210,30-0,0,0);put(30,-208,0,27.8);let z0=p.z,t=0;while(p.speed>.3&&t<9){G.stepPlayerDrive(p,{brake:true},dt);t+=dt;}out.push(tag+': торможение со 100 км/ч '+(p.z-z0).toFixed(1)+' м за '+t.toFixed(2)+' с');
  put(30,-208,0,0);t=0;while(p.speed<27.8&&t<20){p.z=-208;p.x=30;G.stepPlayerDrive(p,{gas:true},dt);t+=dt;}out.push(tag+': разгон до 100 км/ч '+t.toFixed(1)+' с');
  for(const v of [8,16,30]){put(30,-208,0,v);let lat=0,lean=0;for(let i=0;i<90;i++){p.x=30;p.z=-150;p.speed=v;const h=p.h;G.stepPlayerDrive(p,{left:true},dt);p.x=30;p.z=-150;G.syncBike(p,dt);if(i>40)lat=Math.max(lat,Math.abs(W(p.h-h))/dt*v/9.8);lean=Math.max(lean,Math.abs(p.lean.rotation.z));}
   out.push(tag+': поворот на '+(v*3.6|0)+' км/ч: '+lat.toFixed(2)+' g, крен '+(lean*57.3).toFixed(0)+'°, радиус '+(v*v/9.8/lat).toFixed(1)+' м');}
  put(30,-208,0,22);t=0;let zz=-999;while(Math.abs(W(p.h))<1.5&&t<9){p.x=Math.min(p.x,33);G.stepPlayerDrive(p,{gas:true,left:true},dt);zz=Math.max(zz,p.z);t+=dt;}out.push(tag+': W+A с 80 км/ч, поворот на 90° за '+t.toFixed(1)+' с, вынос '+(zz+208).toFixed(1)+' м, скорость на выходе '+(p.speed*3.6).toFixed(0));
  put(30,-120,0,0);t=0;let mx=0;while(Math.abs(W(p.h))<3&&t<9){G.stepPlayerDrive(p,{gas:p.speed<3.2,left:true},dt);mx=Math.max(mx,Math.abs(p.x-30));t+=dt;}out.push(tag+': разворот во дворе '+t.toFixed(1)+' с, ширина '+mx.toFixed(1)+' м');
  // круг по городу колонной
  const L=1.9*0,R=[[30,-150],[-30,-150],[-30,-30],[-90,-30],[-90,-150],[-150,-150],[-150,-30],[-90,-30],[-30,-30],[30,-30],[30,-150]].map(q=>[q[0]+L,q[1]]);
  put(30,-60,Math.PI,0);G.resetTrail(G.club);M.forEach((u,i)=>{Object.assign(u.b,{x:p.x+(i%2?1.2:-1.2),z:p.z+3.5*(i+1),h:Math.PI,vh:Math.PI,speed:0,steer:0,fallen:false,offBike:false,hp7:Math.PI,w7:0,lz:0});u.catching=false;u.catchRoute=null;u.yieldTo=null;u.b.dynamicHull=true;});
  const log=[];let stuck=0,rev=0,k=0,T=0,wall=0,peer=0,hard=0,far=0,n=0,vm=0,jerk=0,pl=0,mxd=0;while(k<R.length&&T<150){const q=R[k],q2=R[Math.min(k+1,R.length-1)],d=Math.hypot(q[0]-p.x,q[1]-p.z);
   const corner=Math.abs(W(Math.atan2(q2[0]-q[0],q2[1]-q[1])-Math.atan2(q[0]-p.x,q[1]-p.z)))>.5,vc=corner?(wet?8:10.5):27,a=wet?6:9,vs=Math.sqrt(vc*vc+2*a*Math.max(0,d-9));
   if(d<(corner?Math.min(8.5,p.speed*p.speed/(wet?7.4:11.8)+1.2):9)){k++;continue;}
   const df=W(Math.atan2(q[0]-p.x,q[1]-p.z)-p.h),K={gas:p.speed<(Math.abs(df)>.3?(wet?7:9):Math.min(vs,26))-.3,brake:p.speed>(Math.abs(df)>.3?(wet?8.5:11):vs)+.8,left:df>.05,right:df<-.05};
   if(p.speed<.6&&T>3){stuck+=dt;if(stuck>.8)rev=1.1;}else if(p.speed>1)stuck=0;if(rev>0){rev-=dt;stuck=0;K.gas=false;K.brake=true;[K.left,K.right]=[K.right,K.left];}
   G.DYN.bikes=[p,...M.map(u=>u.b)].filter(b=>Math.hypot(b.x-p.x,b.z-p.z)<34);G.DYN.allies=new Set([p,...M.map(u=>u.b)]);
   const c=G.stepPlayerDrive(p,K,dt);if(c)c.peer?peer++:wall++;if(c&&!c.peer&&log.length<5&&!(log.length&&log[log.length-1][3]===k))log.push([p.x|0,p.z|0,+(p.speed.toFixed(1)),k]);if(p.speed>0)G.trailPush(G.club,p.x,p.z);G.syncBike(p,dt);jerk=Math.max(jerk,Math.abs(p.lean.rotation.z-pl)/dt);pl=p.lean.rotation.z;
   M.forEach((u,i)=>{u.grace=0;G.clubFollowing(u,i,dt);G.syncBike(u.b,dt);const c=u.b.contact;if(c){c.peer?peer++:wall++;if(c.normal>5)hard++;}const s=Math.hypot(u.b.x-p.x,u.b.z-p.z);mxd=Math.max(mxd,s);if(s>12+4.4*(i+1)*(1+.22*wet)+3*wet)far++;n++;});vm+=p.speed;T+=dt;}
  out.push(tag+': круг колонной '+(1+M.length)+': '+(k>=R.length?'проехали за '+T.toFixed(0)+' с':'НЕ доехали, точка '+k+' x'+p.x.toFixed(0)+' z'+p.z.toFixed(0)+' h'+p.h.toFixed(2)+' '+JSON.stringify(log))+', средняя '+(vm/(T/dt)*3.6).toFixed(0)+' км/ч, касаний стен '+wall+', своих '+peer+' (из '+n+'), сильных '+hard+', отставших '+(far/n*100).toFixed(1)+'%, хвост до '+mxd.toFixed(0)+' м, скорость крена до '+(jerk*57.3).toFixed(0)+'°/с');
 }
 return out.join('\n');}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        for u in ['test.html']:
            pg=await b.new_page(viewport={'width':500,'height':300});pg.on('pageerror',lambda e:print('PE',str(e)[:200]))
            await pg.goto('http://localhost:8765/'+u);await pg.wait_for_function('window.__G&&__G.MODELS.seventy2',timeout=60000);await pg.wait_for_timeout(3000);await pg.evaluate("document.getElementById('bNew').click()");await pg.wait_for_timeout(1500);await pg.keyboard.press('Escape');await pg.wait_for_timeout(1200)
            print('==',u);print(await pg.evaluate(SIM));await pg.close()
        await b.close()
asyncio.run(main())
