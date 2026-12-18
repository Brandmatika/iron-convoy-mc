import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const grab=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const mocks=`
let agg=0;const aggro=()=>agg++,removeEnemy=o=>{enemies.splice(enemies.indexOf(o),1);};const started=false,enemies=[],wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x)),RACE=false,LIM=217,P=60,B=44,T=0,rects=new Map(),onWalk=(x,z)=>Math.abs(x)<22&&Math.abs(z)<22,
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

const route=routeToClub(-90,150);
assert(route.length>3&&route.at(-1).x===30&&route.at(-1).z===-90,'rally route reaches garage intersection');
assert(route.some((p,i)=>i>0&&p.z<=30&&route[i-1].z>=90&&BRIDGES.includes(p.x)),'club must use a legal bridge');
const actor={x:30,z:-113};assert(rescueOwnBike(actor));assert.equal(BIKES.length,1);assert.equal(BIKES[0],ownBike);assert(!rescueOwnBike(actor));
console.log('ok: terrain support, grounded jump, contextual auto-mount, car sweep, garage route and unique own bike');
`;
vm.runInNewContext(mocks+grab('const WOODS=','const DIST=')+grab('function addRect(','function unstick(')
  +grab('/* ================= physics ================= */','function steerTo(')+grab('function footVertical(','function wrFootMove(')
  +grab('function wrEase(', 'function wrPose(')+grab('function shouldAutoMount(','function wrPickupPoint(')+grab('function carPairDepth(','function cabinDriver(')
  +grab('function garageSpot(','function clubReturn(')+grab('function edgeOK(','function lanePt(')+suite,{assert,Math,console});
