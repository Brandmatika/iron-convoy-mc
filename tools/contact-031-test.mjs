import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const mock=`
const MOUNTAIN=false,RACE=false,P=60,B=44,LIM=217,rects=new Map(),inRiver=()=>false,onWalk=()=>false;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x));
const WR={on:false},DRIVE={car:null},T=0,started=true,BIKES=[],hits=[];
function crash(c){if(['together','split'].includes(impactTier(c)))hits.push(c);}
function makeBike(x,z,h,sp=0){return {x,z,h,vh:h,speed:sp,dynamicHull:true,steer:0,lean:{rotation:{z:0}},wheels:[]};}
function placeBike(b){player=b;BIKES.splice(0,BIKES.length,b);DYN.bikes=[b];DYN.allies=new Set([b]);DYN.cars=[];hits.length=0;return b;}
let player;
`;
const tests=`
let replay=0;
for(const hz of [20,60]){
 const dt=1/hz;
 for(const sign of [-1,1])for(const ang of [.24,.51,.59]){
   rects.clear();addRect(...(sign>0?[-88.9,-88]:[-92,-91.1]),-130,-65);
   const b=placeBike(makeBike(-90,-96,sign*ang,28));
   for(let i=0;i<Math.ceil(hz*.52);i++){
     const c=stepPlayerDrive(b,{gas:true},dt);
     if(c){replay++;assert.equal(impactTier(c),'courtesy','glancing wall stays on seat '+[hz,sign,ang,c.face,c.normal]);crash(c);}
     assert(hullDepth(b,b.x,b.z,0)<.0001);
   }
   assert.equal(hits.length,0);assert(b.z>-95.4,'keeps progress along wall');
 }
 for(const sign of [-1,1]){
   rects.clear();addRect(...(sign>0?[-88.9,-88]:[-92,-91.1]),-130,-65);
   DYN.fixtures=[{x:-90+sign*1.22,z:-96,t:-1}];
   const b=placeBike(makeBike(-90-sign*3.5,-96,sign*Math.PI/2,23));
   for(let i=0;i<hz*.24&&!hits.length;i++){const c=stepPlayerDrive(b,{gas:true},dt);if(c)crash(c);}
   assert(hits.length===1&&hits[0].source==='wall','hard direct wall keeps crash');
 }
 rects.clear();DYN.fixtures=[];
 addRect(-88.9,-88,-99,-91,'prop');
 const prop=placeBike(makeBike(-93.5,-96,Math.PI/2,23));
 let ph=0;for(let i=0;i<hz*.26;i++){const c=stepPlayerDrive(prop,{gas:true},dt);if(c){ph++;assert(c.source==='prop'&&c.soft);crash(c);}}
 assert(ph&&hits.length===0,'tagged fixture stays solid and never throws rider');
 rects.clear();
 const b=placeBike(makeBike(-88.36,hz===20?-86.59:-86.50,0,3));
 const ca={x:-90,z:-90,h:.1,speed:12,c:{L:2.3,W:1.07}};
 DYN.cars=[ca];stepPlayerDrive(b,{},dt);
 sweepTraffic(ca,ca.x+Math.sin(ca.h)*12*dt,ca.z+Math.cos(ca.h)*12*dt,ca.h);
 assert.equal(hits.length,0,'moving oblique edge was center-to-center false wreck');
 rects.clear();addRect(-91,-89,-87.655,-86.5);
 const old=placeBike(makeBike(-88.50,-88.725,0,2));
 const cb={x:-90,z:-90,h:0,speed:12,c:{L:2.3,W:1.07}};
 DYN.cars=[cb];sweepTraffic(cb,-90,-90+12*dt,0);
 assert.equal(hits.length,0,'old overlap cannot count again on unrelated wall limit');
 rects.clear();
 const bike=placeBike(makeBike(-90,-96,0,24));
 const car={x:-90,z:-90,h:0,speed:0,c:{W:1.07,L:2.3}};DYN.cars=[car];
 for(let i=0;i<hz*.4&&!hits.length;i++){const c=stepPlayerDrive(bike,{gas:true},dt);if(c)crash(c);}
 assert(hits.length===1&&hits[0].source==='car','hard direct hit with parked car keeps crash');
 rects.clear();
 const a=placeBike(makeBike(-90,-94,0,23)),a2=makeBike(-90,-90,Math.PI,12);
 BIKES.push(a2);DYN.bikes=[a,a2];
 let soft=0;for(let n=0;n<hz*.6;n++){
  for(const b of [a,a2]){if(moveBike(b,dt)){assert(b.contact.soft);soft++;}assert(bikePairDepth(a,a2)<.0001);}
 }
 assert(soft,'bike pair contacts are detectable and do not crash');
}
assert(replay>12,'fixtures exercised real sweep contacts');
console.log('ok: mirrored side-walls at 3 angles, moving car corner, unrelated pre-overlap, direct wall/car, bike pairs, both step rates');
`;
vm.runInNewContext(mock+src('const WOODS=','const DIST=')+src('function addRect(','function unstick(')
 +src('/* ================= physics ================= */','function steerTo(')+src('function carPairDepth(','function carRoadPose(')+tests,{assert,console,Math});
