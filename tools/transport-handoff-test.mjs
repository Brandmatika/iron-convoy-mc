import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const piece=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j);};
const setup=`
const heroRoot={visible:true,position:{x:1,z:0,set(x,y,z){Object.assign(this,{x,y,z});}},
  quaternion:{setFromAxisAngle(){}},scale:{x:1,clone(){return this;}}};
const actor={root:heroRoot},ownBike={ch:actor,x:0,z:0,h:0,posture:{seatY:1,seatZ:-.3}};
const donor={root:{visible:true}},loan={ch:donor,x:.4,z:.15,h:0,posture:{seatY:1,seatZ:-.3}};
const t={b:loan,x:loan.x,z:loan.z,h:loan.h,mode:null};
const car={c:{L:2.1,W:1.02},x:0,z:0,h:0,speed:0,mode:'controlled'};
let player=ownBike,WR={loc:{},on:true,ph:'foot',t:0},club={leader:ownBike},ready=false,solid=true;
const DYN={foot:null},DRIVE={car:null},K={gas:true,brake:false,left:false,right:false},CHR={pelvis:{x:0,y:.7,z:0}};
function planBikeBoard(b,r){return wrCanMount(b)&&wrReachSeat(b,r)?{sd:1,steps:[]}:null;} function beginBikeBoard(){return wrMount();} function clearRiderProp(){} function animateGameDoor(){} function retireTrafficRider(b){b.ch.root.visible=false;}\nconst UP={},THREE={Quaternion:class{}},V=(x,y,z)=>({x,y,z}),toast=()=>{},resetTrail=()=>{},cabinDriver=()=>{},syncBike=()=>{},groundY=()=>.3,
  wrCanMount=()=>ready,wrReachSeat=()=>ready,pedestrianDepth=()=>Number(solid),wrVisible=()=>!solid,
  wrFoot=()=>{WR.ph='foot';},wrMount=()=>{WR.ph='mount';return true;};
`;
const checks=`
const old=WR.loc;assert(!takeBike(loan,t,heroRoot));assert.equal(player,ownBike);assert.equal(WR.loc,old);assert(!t.mode);assert.equal(donor.root.visible,true);
ready=true;assert(takeBike(loan,t,heroRoot));assert.equal(player,loan);assert.equal(loan.ch,actor);assert.equal(ownBike.ch,null);assert.equal(t.mode,'controlled');assert.equal(donor.root.visible,false);
assert(takeBike(ownBike,null,heroRoot));assert.equal(player,ownBike);assert.equal(ownBike.ch,actor);assert.equal(loan.ch,null);assert.equal(t.mode,'vacant');assert.equal(club.leader,ownBike);
DRIVE.car=car;heroRoot.visible=false;assert(!exitCar());assert.equal(DRIVE.car,car);assert(!heroRoot.visible);
solid=false;car.speed=5;assert(!exitCar());car.speed=0;
assert(exitCar());assert.equal(DRIVE.car,null);assert.equal(car.mode,'vacant');assert.equal(WR.ph,'foot');assert(heroRoot.visible&&!K.gas);
assert(Math.abs(heroRoot.position.x)>car.c.W);
`;
vm.runInNewContext(setup+piece('function carExitPoint(', 'function animateGameDoor(')+piece('function exitCar(', 'function garageSpot(')
  +piece('function nextBikeLoc(', 'function tryVehicleAction(')+checks,{assert,Math});
console.log('ok: blocked bike transfer, only one avatar, return to own bike, blocked and successful car exit');
