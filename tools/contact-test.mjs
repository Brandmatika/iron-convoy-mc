import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// Проверяет те же функции контакта, что подключены в index.html; браузер и ассеты не нужны.
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const from=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j);};
let ctx=vm.createContext({Math,assert,console});
const mocks=String.raw`
const RACE=false,P=60,B=44,LIM=217,T=0,rects=new Map(),inRiver=()=>false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrEase=(t,a,b)=>clamp((t-a)/(b-a),0,1);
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
console.log('ok: swept wall/roll, pedestrian detour, independent curb contacts and true wall.');
`;
vm.runInContext(mocks+from('function blocked(', 'function unstick(')+from('/* ================= physics ================= */','function steerTo(')+
 from('function groundY(', 'function startWreck(')+verify,ctx);
