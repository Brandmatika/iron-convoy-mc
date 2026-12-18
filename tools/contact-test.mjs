import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// Проверяет те же функции контакта, что подключены в index.html; браузер и ассеты не нужны.
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const from=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j);};
let ctx=vm.createContext({Math,assert,console});
const mocks=String.raw`
const RACE=false,MOUNTAIN=false,P=60,B=44,LIM=217,T=0,rects=new Map(),inRiver=()=>false;
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrEase=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const onWalk=(x,z)=>Math.abs(x)<22&&Math.abs(z)<22;
function bike(x,z,h=0,rolled=false){
 const mk=(y,z)=>({rotation:{x:0,z:0},position:{x:0,y,z},userData:{axleY:y}});
 return {x,z,h,vh:h,y:0,speed:0,steer:0,seed:1,wheels:[mk(.43,1.05),mk(.43,-1.05)],wheelR:[.43,.43],
  posture:{seatY:.92,seatZ:-.5,grip:[.45,1.785,.08]},root:{position:{set(){}},rotation:{y:0}},
  lean:{rotation:{x:0,z:rolled?1.42:0},position:{y:0}},fallen:rolled,fallDir:1}
}
`;
const verify=String.raw`
const wall=(x0,x1,z0,z1)=>rects.set('0,0',[[x0,x1,z0,z1]]);
// Скольжение поперёк стены, удар продольным концом, и вертикальный мотоцикл, который упирается рулём при наклоне.
wall(0,2,-5,5);
const a=bike(-5,0,Math.PI/2,true);
a.speed=58;
assert(moveBike(a,.12),'sweep detects the wall beyond an early root probe');
assert(a.x<-1.38,'front tyre stops before the wall');assert.equal(hullHits(a,a.x,a.z,1.42),0);
const rolled=bike(-.93,0,0,true);rolled.lean.rotation.z=0;rolled.fallDir=-1;syncBike(rolled,.05);
assert.equal(hullHits(rolled,rolled.x,rolled.z,rolled.lean.rotation.z),0);
assert(rolled.lean.rotation.z>-.4,'handlebar does not fall through wall');
for(let i=0;i<18;i++)syncBike(rolled,.05);
assert.equal(hullHits(rolled,rolled.x,rolled.z,rolled.lean.rotation.z),0);
const side=bike(5,0,0,true);side.lean.rotation.z=1.42;assert.equal(hullHits(side,5,0,1.42),0);
// Пеший райдер не пересекает собственный лежащий байк, но проходит вокруг него.
rects.clear();const b=bike(0,0,0,true);
assert(riderBikeOverlap(b,-.63,0)>.01);assert(!wrWalkable(b,-.63,0,-2,0));
const stand={position:{x:-2.6,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}};let foundDetour=false;
for(let i=0;i<165;i++){const t=wrWalkToward(b,stand,1.87,-.2,.1);
 if(!t)continue;assert(riderBikeOverlap(b,stand.position.x,stand.position.z)<=.001,'walking stays outside the hull');
 if(Math.abs(stand.position.z)>1.4)foundDetour=true;
 if(Math.hypot(stand.position.x-1.87,stand.position.z+.2)<.14)break;}
assert(foundDetour&&stand.position.x>1.55,'walk seeks a route round the bike');
// Радиус колеса поднимает переднюю ось до ребра; задняя ось ещё на дороге.
const c=bike(0,-23.32);c.speed=4;
const pre=axlePose(c);assert(pre.support[0]>.16&&pre.support[1]===0&&pre.pitch<-.05,'front contact starts before curb edge');
c.z=-22.75;const at=axlePose(c);assert(at.support[0]===.3&&at.support[1]===0);
c.z=-20.6;const after=axlePose(c);assert(after.support.every(v=>v===.3)&&Math.abs(after.pitch)<1e-8);
syncBike(c,.05);assert(Math.abs(c.y-.3)<1e-9);
wall(-2,2,0,1);
const q=bike(0,-2.5);q.speed=18;assert(moveBike(q,.11),'a wall remains solid, not an axle step');
assert(q.z<-1.4,'real wall is not rolled over');
// Быстрый касательный удар не равен фронтальному.
assert.equal(impactTier(contactOf(-1,0,1.8,27)),'bump');
assert.equal(impactTier(contactOf(0,-1,3,10)),'together');
assert.equal(impactTier(contactOf(0,-1,3,17)),'split');
rects.clear();wall(0,2,-6,6);
const d=bike(-1.45,0,0,true);d.lean.rotation.z=-.85;d.fallDir=-1;
const old=d.lean.rotation.z;
const spot=recoverySpot(d,contactOf(-1,0,10,0));
assert.ok(spot,'recovery finds a stable spot near a wall');
assert(hullSegment(d,d.x,d.z,spot.x,spot.z,old),'no translation through wall');
assert(rollSegment(d,spot.x,spot.z,old,0),'no raise through wall');
assert.equal(hullHits(d,spot.x,spot.z,0,spot.yaw),0);
d.x=spot.x;d.z=spot.z;d.h=d.vh=spot.yaw;d.lean.rotation.z=0;d.fallen=false;d.speed=0;
const start=[d.x,d.z,d.h];for(let i=0;i<18;i++){stepPlayerDrive(d,{gas:true,right:true},1/60);syncBike(d,1/60);}
assert(Math.hypot(d.x-start[0],d.z-start[1])>.3,'W actually displaces after recovery');
assert(Math.abs(d.h-start[2])>.015,'A/D turns from recovered low speed');
assert.equal(hullHits(d,d.x,d.z,d.lean.rotation.z),0);
rects.clear();
const e=bike(0,-23.5);e.speed=5;syncBike(e,1/60);
for(let i=0;i<8;i++){e.z+=.08;syncBike(e,1/60);}
assert(e.susp[0].x>e.susp[1].x+.035,'front suspension responds before rear');
const reverse=bike(0,-20.46);reverse.speed=-3;syncBike(reverse,1/60);
for(let i=0;i<35;i++){reverse.z-=.052;syncBike(reverse,1/60);}
assert(reverse.susp[0].x>reverse.susp[1].x+.02,'rear follows its own contact during reverse');
for(const w of e.wheels)assert(Number.isFinite(w.position.y),'finite axle height');
// Even if the previous probes report the same number, a push may not sink deeper.
rects.clear();wall(0,2,-6,6);
let reproduced=false;
for(let x=-1.6;x<-.01&&!reproduced;x+=.02){
 const q=bike(x,0,0,true),u=x+.012,h=q.lean.rotation.z=-1.42,old=hullHits(q,x,0,h);
 if(old&&hullHits(q,u,0,h)===old&&hullDepth(q,u,0,h)>hullDepth(q,x,0,h)+.001){
   assert(!pushBike(q,u-x,0),'equal overlap count must not admit a deeper push');reproduced=true;}}
assert(reproduced,'exercise the previous bug');
rects.clear();addRect(29,37,-6,6);assert(blocked(29.4,0,.2),'spanning rectangle indexed across both cells');
assert(blocked(35,0,.2)&&!blocked(27.8,0,.2));
rects.clear();wall(0,2,-12,12);
const fall=bike(-4,-3,Math.PI/2,true);fall.slide=[26,8];let maxStep=0,slideZ=fall.z;
for(let i=0;i<160;i++){const x=fall.x,z=fall.z;stepFallenBike(fall,1/60);syncBike(fall,1/60);
 assert.equal(hullDepth(fall,fall.x,fall.z,fall.lean.rotation.z),0,'fall sweep avoids wall at every frame');
 assert(fall.root.position.y>=0&&Number.isFinite(fall.root.position.y),'supported pose');
 maxStep=Math.max(maxStep,Math.hypot(fall.x-x,fall.z-z));}
assert(maxStep<.49&&fall.z-slideZ>1&&fall.speed===0,'tangential slide settles without teleporting');
const half=bike(-5,-21.9,0,true);half.lean.rotation.z=1.42;
const frameH=fallenY(half,1.42);half.lean.rotation.z=-1.42;assert(Math.abs(fallenY(half,-1.42)-frameH)<1e-8,'resting height is symmetric at straight curb');
rects.clear();
const bikeAt=bike(0,0,0,true),t={h:Math.PI/2,c:{L:2.1}};
assert(!carRollPastBike(t,-5,0,5,0,bikeAt),'vehicle cannot cross a resting motorcycle');
assert(carRollPastBike(t,-5,5,5,5,bikeAt),'vehicle does not stop outside its lane footprint');
assert(!blocked(-278,-150,.2)&&blocked(-278,-110,.2)&&!blocked(-284,-155,.2)&&blocked(-284,-193,.2),'forest road joins the pass, distant shoulder still blocks');
console.log('ok: 0.25 baselines, equal-count penetration, wall sliding, curb rest, traffic sweep, forest boundary');
`;
vm.runInContext(mocks+from('const WOODS=', 'const DIST=')+from('function addRect(', 'function unstick(')+from('/* ================= physics ================= */','function steerTo(')+
 from('function groundY(', 'function startWreck(')+verify,ctx);
