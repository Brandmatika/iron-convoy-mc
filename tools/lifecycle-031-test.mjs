import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const THREE=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const ext=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return src.slice(i,j);};
const mock=`
const scene=new THREE.Scene(),V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),V3=()=>V(0,0,0);
const RACE=false,CHR={clips:{},pelvis:V(0,.94,0)},traffic=[],K={},BIKES=[],DYN={cars:[],bikes:[],peds:[],fixtures:[],foot:null};
const DRIVE={depart:[],door:null},WR={loc:{},on:true,ph:'foot'},club={},toast=()=>{};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),pick=a=>a[0],wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x));
const WR_ACTION={};let player;
function blocked(x,z,m=0){return Math.abs(x)+m>.80;}
function groundY(){return 0;}
function wrEase(t,a=0,b=1){const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);}
const mat=c=>new THREE.MeshStandardMaterial({color:c}),M={shield:mat(0xabc4d0),chrome:mat(0xc2c2c2)};
const box=(p,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
function planBikeBoard(b,r){return wrCanMount(b)&&wrReachSeat(b,r)?{sd:1,steps:[]}:null;} function beginBikeBoard(){return wrMount();} function clearRiderProp(){} function syncBike(){return;}
function stepFallenBike(){return;}
function removeEnemy(u,keep){u.stashed=keep;}
function wrPickupPoint(){return WR_ACTION.allow?{x:0,z:-1.46,sd:1}:null;}
function recoverySpot(){return WR_ACTION.allow?{x:0,z:0,yaw:0}:null;}
function wrClipIf(){}function resetTrail(){}function wrReachSeat(){return true;}function wrCanMount(b){return !b.fallen;}
function wrMount(){WR.ph='mount';return true;}
function carPointDepth(){return 0;}function carBikeDepth(){return 0;}
function penetration(){return 0;}
`;
const test=`
const foot=new THREE.Group();scene.add(foot);foot.position.set(0,0,8);
player={x:0,z:8,h:0,posture:{seatY:.9,seatZ:-.46},ch:{root:foot}};
const b={x:0,z:0,y:0,h:0,vh:0,steer:.1,speed:14,posture:{seatY:.9,seatZ:-.46},lean:new THREE.Group()};
const person=new THREE.Group();b.lean.add(person);scene.add(b.lean);b.ch={root:person};
const u={b,state:'chase',hp:0};BIKES.push(b);
fallEnemy(u);assert(u.state==='fallen'&&b.recoverable);
tickDefeatedEnemy(u,.40);assert(!b.ch&&scene.children.includes(person),'fallen actor independent of bike in narrow corridor');
for(let i=0;i<14;i++)updateDepartures(.04);
assert(person.rotation.z>1.4&&Math.abs(person.position.x)<.02,'settled visible on side through narrow-corridor fallback');
tickDefeatedEnemy(u,1.0);const abandoned=traffic.at(-1);
assert(u.stashed&&abandoned.b===b&&abandoned.mode==='abandoned','one exact recoverable bike retained');
const shell={c:{W:1.05,L:2.3},x:0,z:0,h:0};assert.equal(carFootprint(shell,0,.14,0),0,'defeated state does not create a road trap');
const original=player;
assert(!takeBike(b,abandoned,foot)&&player===original,'not claiming a blocked pickup');
WR_ACTION.allow=true;assert(takeBike(b,abandoned,foot)&&player===b&&WR.ph==='walk'&&WR.action,'safe lift then seat without resurrecting NPC');
assert(!b.recoverable&&abandoned.mode==='controlled'&&original.ch===null);
const car={x:0,z:-1.8,h:0,speed:0,c:{W:1.05,L:2.3,root:new THREE.Group(),g:new THREE.Group()}};
car.c.root.add(car.c.g);scene.add(car.c.root);
const body=box(car.c.g,2,1,3,0,.63,0,mat(0x6b6572)),old=body.material;
const q={side:-1};animateGameDoor(car,q);assert(body.material!==old&&DRIVE.door.node.visible);
const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <clipping_planes_fragment>'};
body.material.onBeforeCompile(shader,{});updateDepartures(.28);
assert(DRIVE.door.node.rotation.y<-.7&&shader.uniforms.uCabOpen.value>.7);
assert(shader.fragmentShader.includes('discard'));updateDepartures(.77);assert(DRIVE.door===null&&body.material===old,'single reusable vehicle body fully restored');
traffic.push({...car,mode:'parked',parked:true});assert(loanTrafficTarget({position:V(-1.55,0,-1.8)})===traffic.at(-1),'stationary parked body eligible');
traffic.at(-1).dead=true;
assert(loanTrafficTarget({position:V(-1.55,0,-1.8)})!==traffic.at(-1),'destroyed car not selectable');
assert.equal(carPairDepth(shell,0,-1.8,0,traffic.at(-1)),0,'dead wreck no permanently blocking car footprint');
console.log('ok: NPC down in pinched lane, bounded abandoned bike handoff, parked/dead separation, animated door cutaway and restoration');
`;
new Function('THREE','assert',mock+ext('function carPairDepth(','function sweepTraffic(')+ext('function loanTrafficTarget(','function carExitPoint(')+ext('function clearGameDoor(','function exitCar(')
 +ext('function nextBikeLoc(','function tryVehicleAction(')+ext('function fallEnemy(','function damageMember(')+test)(THREE,assert);
