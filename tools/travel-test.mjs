import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const grab=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const mocks=`
function clearRiderProp(){} let agg=0;const traffic=[],addHeat=()=>{},streetReaction=(p,k)=>{p.event=k;};const aggro=()=>agg++,removeEnemy=o=>{enemies.splice(enemies.indexOf(o),1);};const started=false,enemies=[],wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x)),RACE=false,MOUNTAIN=false,LIM=217,P=60,B=44,T=0,rects=new Map(),onWalk=(x,z)=>Math.abs(x)<22&&Math.abs(z)<22,
  inRiver=()=>false,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),toast=()=>{};
const GARAGE={x:30,z:-113},RIV={z0:38,z1:82},BRIDGES=[-90,30,150],RC=[-210,-150,-90,-30,30,90,150,210],DIRS=[[0,1],[1,0],[0,-1],[-1,0]];
const BIKES=[],WR={on:true},DRIVE={retrieve:false},ownBike={x:145,z:45,wheels:[],root:{position:{set(){}},rotation:{}},lean:{rotation:{z:0,set(){}},position:{}}};
const player=ownBike;BIKES.push(ownBike);let shake=0;
const toVec=(x,z)=>({x,z});
function car(x,z,h=0,L=2.2,W=1.06){
 let t={x,z,h,speed:0,c:{L,W}};t.c.root={position:{set(x,y,z){this.x=x;this.y=y;this.z=z;}},rotation:{set(x,h,z){this.x=x;this.y=h;this.z=z;}}};return t;}
`;
const suite=`
assert(woodsHeight(-268,-166)>2.5,'walkable woods slope has measurable vertical relief');
assert(woodsHeight(-253,-157)<.07,'forest road kept clear and flat');
assert.equal(terrainHeight(0,0),.3);
const walker={};let y=terrainHeight(-268,-166),base=y,apex=y,land=0;
for(let i=0;i<120;i++){y=footVertical(walker,y,base,1/60,i===0||i===9);apex=Math.max(y,apex);if(!walker.inAir&&i>0){land=i;break;}}
assert(apex-base>.83&&apex-base<1.05&&land<55&&y===base,'one grounded jump settles on terrain');
assert(shouldAutoMount({kind:'crash',autoMount:true,t:.6},{})&&!shouldAutoMount({kind:'crash',autoMount:true,t:.6},{right:true}));
assert(!shouldAutoMount({kind:'park',autoMount:true,t:2},{})&&!shouldAutoMount({kind:'crash',autoMount:true,t:.17},{}));
const parked=car(0,0),q=car(0,-8);DYN.cars=[parked,q];
assert(carPointDepth(parked,0,0)>0&&carPointDepth(parked,3,0)===0);
q.speed=21;for(let i=0;i<50;i++)driveCar(q,{gas:true},1/60);
assert(q.z< -4.1&&carFootprint(q,q.x,q.z,q.h)<1e-7,'car brake sweep prevents overlap: '+[q.x,q.z,carFootprint(q,q.x,q.z,q.h)]);
assert(!carRollPastFoot(parked,0,-7,0,7,{x:0,z:0}),'a moving car cannot pass through a standing actor');
DYN.cars=[];
const slope=car(-268,-167,Math.PI*.07),before=terrainHeight(slope.x,slope.z);
syncDriveCar(slope);assert(slope.c.root.position.y>=before,'wheels use the same hill support');
for(let i=0;i<45;i++)driveCar(slope,{gas:true},1/60);
assert(slope.z>-166&&Math.abs(slope.c.root.rotation.x)>.01,'car traverses and pitches on a slope');
const smooth=car(-90,-90);smooth.speed=10;driveCar(smooth,{gas:true,hand:true},1/60);
assert(smooth.speed<9.7,'Space wins over W');smooth.speed=-5;driveCar(smooth,{brake:true,hand:true},1/60);
assert(smooth.speed>-4.7,'Space brakes reverse');
const tread=car(-269,-169,.45);const P4=syncDriveCar(tread,.02);
assert(P4.slots.length===4&&new Set(P4.slots.map(w=>Math.round(w.road*1000))).size===4);
assert(new Set(tread.suspension).size===4,'four separate suspension springs');
const npc=car(59,-57),ped={x:59,z:-51};DYN.foot=ped;DYN.cars=[npc];
assert(!sweepTraffic(npc,59,-45,0)&&npc.z< -53.4,'moving traffic blocks for stationary walker');
DYN.foot=null;DYN.cars=[];
const stranger={},rival={},neutral={},riding=car(0,0);
enemies.push({b:rival,g:neutral,state:'guard'});
assert(!carRecognized(riding,neutral)&&!recognizeCarContact(riding,stranger,20));
assert(!recognizeCarContact(riding,rival,2)&&agg===0);
assert(recognizeCarContact(riding,rival,5)&&agg===1&&carRecognized(riding,neutral));
assert(!recognizeCarContact(riding,rival,5)&&agg===1&&!carRecognized(riding,{}));
const rb={x:-90,z:-90,h:0,vh:0,speed:2,steer:0,root:{position:{set(){}},rotation:{}},lean:{position:{},rotation:{x:0,z:0}},wheels:[]},
      npcRival={b:rb,g:{},state:'guard'};
enemies.push(npcRival);
assert(rivalCarImpact(riding,rb,5)&&!rb.fallen);
assert(rivalCarImpact(riding,rb,12)&&rb.fallen&&npcRival.state==='tumbled');
let maxRoll=0;
for(let i=0;i<180&&npcRival.state==='tumbled';i++){updateCarTumble(npcRival,1/60);maxRoll=Math.max(maxRoll,Math.abs(rb.lean.rotation.z));}
assert(maxRoll>.6&&npcRival.state==='chase'&&!rb.fallen&&enemies.includes(npcRival),'visible tumble and safe controlled recovery');
assert(!rivalCarImpact(riding,{},18),'no reaction from unrelated actor');

const policy={clubMode:'follow',waitT:0};for(let i=0;i<600;i++)policy.clubMode=clubPolicy(policy,1/60,false,false,2);
assert.equal(policy.clubMode,'wait','club stays by last bike indefinitely when close');
assert.equal(clubPolicy(policy,1/60,false,false,149),'wait','no premature return before 150m');
for(let i=0;i<43;i++)policy.clubMode=clubPolicy(policy,1/60,false,false,151);
assert.equal(policy.clubMode,'home','club rides home after becoming distant');
assert.equal(clubPolicy(policy,1/60,false,false,135),'home','hysteresis avoids flip near threshold');
assert.equal(clubPolicy(policy,1/60,true,false,200),'follow','new bike takes convoy even far from clubhouse');
assert.equal(clubPolicy(policy,1/60,false,true,0),'home','switching to car routes club home');
for(const hz of [20,60]){
  const t=car(-90,-98),rb={x:-90,z:-90,h:0,vh:0,speed:0,lean:{rotation:{x:0,z:0}},wheels:[]},
    chief={b:rb,g:{},state:'chase',police:true};
  enemies.push(chief);BIKES.push(rb);DYN.bikes=[rb];DYN.cars=[t];DRIVE.car=t;t.speed=18;
  for(let i=0;i<hz&&chief.state!=='tumbled';i++)driveCar(t,{gas:true},1/hz);
  assert.equal(chief.state,'tumbled','real first swept contact reacts at '+hz);
  assert(rb.fallen&&carFootprint(t,t.x,t.z,t.h)<1e-7,'arcade response does not drive into NPC');
  enemies.splice(enemies.indexOf(chief),1);BIKES.pop();DYN.bikes=[];DYN.cars=[];DRIVE.car=null;
  const hand=car(-90,-130);hand.speed=18;let peak=0;
  for(let i=0;i<Math.ceil(hz*.65);i++){driveCar(hand,{gas:true,left:true,hand:true},1/hz);peak=Math.max(peak,Math.abs(hand.skid));}
  assert(peak>.28&&hand.speed>8,'readable retained handbrake drift '+[hz,peak,hand.speed]);
  for(let i=0;i<hz*.7;i++)driveCar(hand,{gas:true},1/hz);
  assert(Math.abs(hand.skid)<.05,'recenter after letting go');
}
const signal={x:-90,z:-90,t:-1},auto=car(-90,-96);DRIVE.car=auto;DYN.fixtures=[signal];DYN.cars=[auto];auto.speed=15;
for(let i=0;i<60&&signal.t<0;i++)driveCar(auto,{gas:true},1/60);
assert(signal.t===0&&carFootprint(auto,signal.x,signal.z,0)===0,'fallen signal no longer creates invisible barrier');
assert(!knockFixture(signal,auto.h),'only one knock event until restoration');DYN.fixtures=[];DYN.cars=[];DRIVE.car=null;
for(const hz of [20,60]){
 const c=car(-90,-93);c.speed=12;DRIVE.car=c;DYN.cars=[c];
 const full=(12+8.4/hz)/hz,step=full/Math.ceil(full/.067),actor={},z=c.z;
 DYN.peds=[{x:c.x,z:z+step+c.c.L+.29-.0005,actor}];
 driveCar(c,{gas:true},1/hz);
 assert.equal(actor.event,'fender','micro pedestrian contact '+hz);
 c.x=-90;c.z=z;c.h=0;c.vh=0;c.speed=12;DYN.peds=[];
 const signal={x:c.x,z:z+step+c.c.L+.20-.00005,t:-1};
 DYN.fixtures=[signal];driveCar(c,{gas:true},1/hz);
 assert.equal(signal.t,0,'micro signal contact '+hz);
 DYN.fixtures=[];DYN.cars=[];DRIVE.car=null;
}
for(const hz of [20,60]){
  const self=car(-90,-90),front=car(-90,-85.38),rear=car(-90,-94.62);
  Object.assign(front,{mode:'parked'});Object.assign(rear,{mode:'parked'});
  DRIVE.car=self;DYN.cars=[self,front,rear];
  for(let i=0;i<6*hz;i++){driveCar(self,{gas:true},1/hz);
    assert(carFootprint(self,self.x,self.z,self.h)<1e-7&&carFootprint(front,front.x,front.z,front.h)<1e-7,'parked actor sweep '+hz);}
  assert(front.z+85.38>.4&&front.z+85.38<=1.2500001&&self.z+90>.6,'bounded push in tight parking '+hz);
  assert.equal(rear.z,-94.62);assert(Number.isFinite(front.nudgeOriginX));
  DYN.cars=[];DRIVE.car=null;
}
const route=routeToClub(-90,150);
assert(route.length>3&&route.at(-1).x===30&&route.at(-1).z===-90,'rally route reaches garage intersection');
assert(route.some((p,i)=>i>0&&p.z<=30&&route[i-1].z>=90&&BRIDGES.includes(p.x)),'club must use a legal bridge');
const actor={x:30,z:-113};assert(rescueOwnBike(actor));assert.equal(BIKES.length,1);assert.equal(BIKES[0],ownBike);assert(!rescueOwnBike(actor));
console.log('ok: terrain support, grounded jump, contextual auto-mount, car sweep, garage route and unique own bike');
`;
vm.runInNewContext('const scrapeCar8=()=>{};'+mocks+grab('const WOODS=','const DIST=')+grab('function addRect(','function unstick(')
  +grab('/* ================= physics ================= */','function steerTo(')+grab('function footVertical(','function wrFootMove(')
  +grab('function wrEase(', 'function wrPose(')+grab('function shouldAutoMount(','function wrPickupPoint(')+grab('function carPairDepth(','/* ===== 3D-кабина')+grab('function knockFixture(','function hitPoles(')
  +grab('function garageSpot(','function clubReturn(')+grab('function edgeOK(','const CITY8=')+suite,{assert,Math,console});
