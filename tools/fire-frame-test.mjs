import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function part(a,b){
  const i=page.indexOf(a),j=page.indexOf(b,i+1);
  assert(i>=0&&j>i,'game code markers');
  return page.slice(i,j);
}
const setup=`
const enemies=[{state:'patrol',b:{x:2,z:30,y:0}}],RACE=false,rTraffic=[],traffic=[],groups=[];
const player={x:0,z:0,h:0,ch:{root:{position:{x:4,z:8}}},offBike:false};
const K={},WR={on:false,ph:'',t:0},D=()=>5,ENEMY_FRONT={},guards={};
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),
  rnd=(a,b)=>(a+b)/2,toast=()=>{},addHeat=()=>{},damageEnemy=()=>{},damageCar=()=>{},aggro=()=>{};
let T=1,started=false,ammo=120,fireCd=0,noAmmoT=0,dot,shots=[],usedHand=0,usedBike=0;
function streetActorNear(){return null;}
function updShotDot(target,show,locked){dot={show,locked};assert(Number.isFinite(target.x));assert(Number.isFinite(target.z));}
function footShotOrigin(){usedHand++;return {x:4,y:1.2,z:8};}
function muzzle(){usedBike++;return {x:0,y:1.8,z:0};}
function shotFX(x,z){shots.push([x,z]);}
`;
const verify=`
assert.doesNotThrow(step,'initial city frame');
assert.equal(dot.show,false,'reticle hidden before gameplay');
assert.equal(shots.length,0);
started=true;K.fire=true;step();
assert.equal(usedBike,1);assert.equal(usedHand,0);assert.equal(dot.show,true);
WR.on=true;WR.ph='foot';player.offBike=true;fireCd=0;step();
assert.equal(usedBike,1);assert.equal(usedHand,1);assert.equal(ammo,118);
assert.equal(shots.at(-1)[0],4);assert.equal(shots.at(-1)[1],8);
K.fire=false;T=1.55;step();assert.equal(usedHand,2,'aim is still raised after release');assert.equal(ammo,118);
T=2.6;step();assert.equal(usedHand,2,'aim lowers after the hold');
K.fire=true;WR.ph='fly';fireCd=0;step();
assert.equal(shots.length,2);assert.equal(dot.show,false);
`;
vm.runInNewContext(setup+part('function shotState(', 'function footShotOrigin(')
  +'function step(){'+part('  /* --- player fire --- */','  /* --- members return fire --- */')+'}'+verify,{assert,Math});
console.log('ok: initial frame and gameplay shot origin (seated, on foot, in flight)');
