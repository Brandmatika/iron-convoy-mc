import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ext=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const out=new Function('assert',`
const MOUNTAIN=true,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x));
function wrEase(t,a=0,b=1){const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);}
`+ext('const MT={','function onWorld(')+ext('const TR={','function buildRaceWorld(')+
ext('function mountainSuspension(','function syncBike(')+ext('function flexBrush(','function updTrees(')+`
buildTrackPts();assert.equal(TR.len,1280);
assert(mountainRoad(640)-mountainRoad(0)>65,'usable vertical scale');
assert(Math.max(...Array.from({length:18},(_,i)=>i*70).map(z=>mountainRidge(mountainX(z)+169,z)-mountainRoad(z)))>60,'physical hills beside route');
const z=295,c=mountainX(z);assert(!raceDepth(c+14,z,.25)&&raceDepth(c+20,z,.25)>0,'brush shoulder is traversable, outer trail boundary firm');
for(const hz of [20,60])for(const speed of [7,18,26])for(const [z,w] of MT.ramps){
  const b={z:z-w*3,speed},dt=1/hz;let j=0,landed=0,peak=0,settle=Infinity;
  const y=z=>(mountainRoad(z-.98)+mountainRoad(z+.98))/2;
  mountainSuspension(b,y(b.z),0);
  for(;b.z<z+w*5;b.z+=dt*speed){
    const f=y(b.z),before=b.mt.air,h=mountainSuspension(b,f,dt);
    assert(h+.000001>=f,'no penetration of axle support');
    if(!before&&b.mt.air)j++;
    if(before&&!b.mt.air){landed++;assert(b.mt.land>=0&&b.mt.land<=.135);settle=h-f;}
    peak=Math.max(peak,h-f);
  }
  assert(!b.mt.air);
  if(speed===7)assert.equal(j,0,'slow roll stays grounded');
  else{assert(j===1&&landed===1,'one launch/landing per ridge '+[z,speed,hz,j,landed,peak]);assert(peak>.022&&peak<4.10&&settle===0,'short positive air time and exact landing '+[z,speed,hz,peak,settle]);}
}
const t={x:10,z:11};for(let i=0;i<25;i++)flexBrush(t,{x:9,z:10},.075);
assert(t.flexX>.1&&t.flexZ>.1);
const x=t.flexX;for(let i=0;i<45;i++)flexBrush(t,{x:25,z:20},.075);
assert(Math.abs(t.flexX)<x*.001);
return true;
`)(assert);
assert(out);console.log('ok: separate mountain route/ridge, three ramps at 20/60Hz, brush bend and recovery');
