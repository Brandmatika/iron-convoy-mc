import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+1));
const ctx=`
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x)),
  onWalk=()=>false,WOODS={entry:-200},P=60,B=44,RACE=false,T=0;
let wall=-10;
const penetration=(x,z,r)=>Math.max(0,wall+r-x),blocked=(x,z,m=0)=>x<wall+m,
 terrainHeight=(x,z)=>z<3?0:z<4?(z-3)*.26:.26,
 terrainCross=(x,z,a,b)=>Math.abs(terrainHeight(x,z)-terrainHeight(a,b))<.78;
const bike=(x,z,h=0,roll=0)=>({x,z,h,vh:h,speed:0,steer:0,fallen:Math.abs(roll)>.4,
 dynamicHull:true,lean:{rotation:{z:roll}},wheels:[],posture:{seatY:.92,seatZ:-.5,grip:[.43,1.65,.04]}});
const foot=(x,z)=>({position:{x,z}});
`;
const t=`
const b=bike(0,0,0,1.42), r=foot(-.575,.525);DYN.bikes=[b];
assert(pedestrianDepth(b,r.position.x,r.position.z)>.1,'the exact reported starting overlap is present');
for(let i=0;i<90;i++)wrSeparate(b,r,1/60);
assert(pedestrianDepth(b,r.position.x,r.position.z)<.001,'release known plateau near fallen bike: '+JSON.stringify(r.position));
b.lean.rotation.z=-1.42;r.position.x=.575;r.position.z=.525;
for(let i=0;i<90;i++)wrSeparate(b,r,1/60);
assert(pedestrianDepth(b,r.position.x,r.position.z)<.001,'repeat on opposite fall side');
const ally=bike(0,0),own=bike(15,15),p=foot(-2,0);DYN.bikes=[ally,own];
wrSweep(own,p,2,0);
assert(p.position.x<-.46,'walk sweep blocks allied rider even over full path');
DYN.bikes=[own,b];p.position.x=-3;p.position.z=.27;
wrSweep(own,p,3,.27);
assert(p.position.x<.67,'unridden fallen bike also blocks the pedestrian sweep');
const a=bike(-1.6,0,Math.PI/2),o=bike(1.6,0,-Math.PI/2);DYN.bikes=[a,o];a.speed=o.speed=32;
for(let i=0;i<2;i++){moveBike(a,.05);moveBike(o,.05);}
assert(a.x<o.x&&bikePairDepth(a,o)<.003,'head-on two-step tunnel regression');
a.x=o.x=0;a.h=o.h=0;a.speed=o.speed=0;
assert(bikePairDepth(a,o)>.15,'fully coincident starts are detected');
for(let i=0;i<60;i++){escapeBikeOverlap(a,1/60);escapeBikeOverlap(o,1/60);}
assert(bikePairDepth(a,o)<.004,'fully coincident bikes do not remain unresolved');
DYN.bikes=[b];wall=-1.4;b.x=.28;b.lean.rotation.z=1.42;p.position.x=-.91;p.position.z=.18;
for(let i=0;i<110;i++)wrSeparate(b,p,1/60);
assert(p.position.x>=wall+.30-1e-6,'foot solver never enters solid wall');
assert(bikeDynamicDepth(b,b.x,b.z,b.lean.rotation.z,b.h)<.01);
const sk=bike(-.47,2,Math.PI*.84,1.12);DYN.bikes=[sk];sk.slide=[-3.4,3.55];
wall=-1.65;const q0=hullDepth(sk,sk.x,sk.z,sk.lean.rotation.z);
for(let i=0;i<60;i++){stepFallenBike(sk,1/60);assert(hullDepth(sk,sk.x,sk.z,sk.lean.rotation.z)<=q0+.0001);}
assert(sk.z>2.28&&Math.abs(sk.speed)<.18,'fallen bike slides along wall and settles');
for(const hz of [20,60])for(const sign of [-1,1]){
  const jam=bike(.3,3.5,0,1.42),actor=foot(-.275,4.025),ally=bike(3,5);
  wall=-1.6;DYN.cars=[{x:1.25,z:1.75,h:0,c:{W:1.07,L:2.3}}];DYN.bikes=[jam,ally];
  assert(hullDepth(jam,jam.x,jam.z,jam.lean.rotation.z)===0);
  for(let i=0;i<hz*7;i++){
    wrSeparate(jam,actor,1/hz);
    if(sign>0){const a=(i%12)*Math.PI/6,d=3.65/hz;wrSweep(jam,actor,actor.position.x+Math.sin(a)*d,actor.position.z+Math.cos(a)*d);}
    assert(!footStatic(actor.position.x,actor.position.z)&&carPointDepth(DYN.cars[0],actor.position.x,actor.position.z)===0,'no new wall or car overlap');
  }
  assert(pedestrianDepth(jam,actor.position.x,actor.position.z)<.001,'mixed-corner escape '+hz+' '+sign+' '+JSON.stringify(actor));
}

for(const hz of [20,60]){
  const a=bike(-90,-94,0),q=bike(-90,-90,0);wall=-200;DYN.cars=[];DYN.bikes=[a,q];DYN.allies=new Set([a,q]);
  a.speed=19;let soft=0;
  for(let i=0;i<hz;i++){
    const h=stepPlayerDrive(a,{gas:true},1/hz);if(h){assert(h.soft&&impactTier(h)==='courtesy');soft++;}
    assert(bikePairDepth(a,q)<.0001&&q.x===-90&&q.z===-90&&!q.fallen,'ally safety while moving and stationary');}
  assert(soft&&Math.abs(a.x+90)>.28,'head-on courtesy input finds a tangent');
  assert(a.z>-93.2);
  const w=foot(-91.8,-90);DYN.bikes=[q];wrSweep(a,w,-88.5,-89.82);
  assert(riderBikeOverlap(q,w.position.x,w.position.z)<.0001,'foot cannot enter ally');
  const still=bike(-90,-90,0),turn=bike(hz===20?-88.9:-89.225,-91.875,0);
  turn.speed=8;DYN.allies=new Set([still,turn]);DYN.bikes=[still,turn];
  for(let j=0;j<hz;j++){steerTo(turn,-1.5,1/hz,2.4);assert(bikePairDepth(turn,still)<.0001,'no overlap from yaw alone');moveBike(turn,1/hz);assert(bikePairDepth(turn,still)<.0001);}
  DYN.allies.clear();DYN.bikes=[];wall=-95;
  const h=bike(-93,-95,-Math.PI/2);h.speed=22;
  let hard;for(let i=0;i<Math.ceil(.3*hz);i++)hard=stepPlayerDrive(h,{gas:true},1/hz)||hard;
  assert(hard&&!hard.soft&&impactTier(hard)!=='courtesy','hard wall still has ordinary contact');
}
\nconsole.log('ok: exact 0.27 fallen-bike plateau, left/right repeat, ally sweep, head-on, coincident recovery, wall + terrain slide');
`;
vm.runInNewContext(ctx+src('/* ================= physics ================= */','function drive(b,')
  +src('function riderBikeOverlap(','function wrRoute(')+t,{assert,Math,console});
