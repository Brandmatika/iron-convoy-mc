import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const setup=`
const enemies=[{state:'patrol',b:{x:2,z:30,y:0}}],RACE=false,rTraffic=[],traffic=[],groups=[];
const player={x:0,z:0,h:0,ch:{root:{position:{x:4,y:.25,z:8}}},offBike:false};
const late9=()=>{},FOES=[],W9={shotN:0},GUN={cur:2,shells:24,bar:2,re:0},onFeet=()=>false,gunNow=()=>'pistol',hasAmmo9=()=>ammo>0,melee9=()=>{},reload9=()=>{},sawedShot=()=>{},foot8=()=>null,K={},ORBIT={pointer:null,mouseFire:false,yaw:0,target:null,markOn:false},DRIVE={car:null,entry:null},WR={on:false,ph:'',t:0},D=()=>5,ENEMY_FRONT={},guards={};
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),
  rnd=(a,b)=>(a+b)/2,toast=()=>{},addHeat=()=>{},damageCar=()=>{},aggro=()=>{},groundY=()=>0;
const focus=player;
const footViewBasis=b=>b.h;
let T=1,dt=1/60,started=false,ammo=120,fireCd=0,noAmmoT=0,dot,shots=[],usedHand=0,usedBike=0,hits=0,wall=false;
const blocked=(x,z)=>wall&&z>14;
function damageEnemy(){hits++;}
function streetActorNear(){return null;}
function updShotDot(target,show,locked){dot={target,show,locked};assert(Number.isFinite(target.x));assert(Number.isFinite(target.z));}
function footShotOrigin(){usedHand++;return {x:4,y:1.2,z:8};}
function muzzle(){usedBike++;return {x:0,y:1.8,z:0};}
function shotFX(x,z,a,b,c,v,y,e){shots.push({x,z,a,b,y,e});}
`;
const verify=`
assert.doesNotThrow(step);assert.equal(dot.show,false);assert.equal(shots.length,0);
started=true;K.fire=true;step();
assert.equal(usedBike,1);assert.equal(usedHand,0);assert(dot.show);
WR.on=true;WR.ph='foot';player.offBike=true;fireCd=0;
step();assert.equal(shots.length,1,'let the pose rise first');
K.fire=false;
for(let i=0;i<7;i++){T+=dt;step();}
assert.equal(shots.length,2,'tap fires once after posing, even after release');
assert(usedHand>3&&ammo===118&&dot.locked);assert.equal(shots.at(-1).x,4);assert.equal(shots.at(-1).z,8);
assert.equal(shots.at(-1).e,dot.target.y);assert.equal(shots.at(-1).b,dot.target.z);
let before=usedHand;T=1.55;step();assert(usedHand>before,'raised after release');assert.equal(ammo,118);
before=usedHand;T=2.6;step();assert.equal(usedHand,before);
K.fire=true;WR.ph='fly';fireCd=0;step();assert(!dot.show&&shots.length===2);
WR.ph='carEntry';step();assert(!dot.show&&shots.length===2);
WR.ph='car';step();assert(!dot.show&&shots.length===2);
WR.ph='foot';ORBIT.pointer=2;ORBIT.pressedAt=T;step();assert(shots.length===2);
ORBIT.pointer=null;wall=true;WR.aimWeight=1;T=3;fireCd=0;step();
assert(dot.target.blocked&&!dot.locked&&dot.target.z<15);assert.equal(shots.at(-1).b,dot.target.z);assert.equal(hits,2);
const rear={state:'chase',b:{x:4,z:-28,y:0}};enemies.push(rear);ORBIT.target=rear;ORBIT.markOn=true;ORBIT.until=5;
wall=false;T=4;fireCd=0;step();assert(dot.locked&&shots.at(-1).b<0&&hits===3,'active virtual rear marker uses same virtual trace without turning avatar');
`;
vm.runInNewContext(setup+src('function shotState(', 'function footShotOrigin(')+src('function gameAimTrace(', 'function updShotDot(')+src('function gameMarkAnchor(', 'function cycleGameMark(')
  +'function step(){'+src('  /* --- player fire --- */','  /* --- members return fire --- */')+'updShotDot(aimMark,started&&st.ready,aimLocked);}'+verify,{assert,Math});
console.log('ok: game aim pose window, target/trace match, wall interception, no action during orbit, flight, entry or driving');
