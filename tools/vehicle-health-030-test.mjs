import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=src.slice(src.indexOf('function damagePlayer('),src.indexOf('function knockedOut('));
const result=new Function('assert',`let hp=71,hurtA=0,T=1,ko=0,fx=[],toasts=[];
const CAR={on:false},WR={},DRIVE={car:null},sparkP=0,emit=(...v)=>fx.push(v),toast=t=>toasts.push(t),knockedOut=()=>ko++;
`+code+`
const own={x:1,z:2,y:0},c={hp:3,speed:10,x:12,z:19,y:.2,h:0};
DRIVE.car=c;hitControlledActor(c,12);assert.equal(hp,71);assert.equal(vehicleHP(c),88);
assert.deepEqual(fx[0].slice(1,4),[12,1.23,19]);assert.equal(hurtA,0);
c.hp=2;assert.equal(vehicleHP(c),88);
for(let i=0;i<8;i++)hitControlledActor(c,12);
assert(c.dead&&c.speed===0);assert.equal(vehicleHP(c),0);assert.equal(toasts.length,1);assert.equal(hp,71);
hitControlledActor(own,20);assert.equal(hp,71); 
DRIVE.car=null;hitControlledActor(own,5);assert.equal(hp,66);assert(hurtA>0&&ko===0);
return true;`)(assert);
assert(result);console.log('ok: controlled car damage/disable, body stays unchanged; foot changes rider HP');
