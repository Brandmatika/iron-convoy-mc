import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const d=Buffer.from(fs.readFileSync(new URL('../m/people.js',import.meta.url),'utf8').split('body:"')[1].split('"')[0],'base64');
const glb=JSON.parse(d.subarray(20,20+d.readUInt32LE(12)).toString());
const THREE=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const ext=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
const body=`const V=(x,y,z)=>new THREE.Vector3(x,y,z),V3=()=>V(0,0,0),UP=V(0,1,0);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrapA=x=>Math.atan2(Math.sin(x),Math.cos(x));
const _rp=new THREE.Quaternion(),_rq=_rp.clone(),CHR={clips:{Jog_Fwd_Loop:true}},K={},ORBIT={yaw:0,follow:0};
const r=new THREE.Group(),s=new THREE.Scene(),B={},b={h:0,ch:{root:r,B}},WR={t:0};
s.add(r);const bones=glb.nodes.slice(0,65).map(o=>{
  const a=new THREE.Bone();a.name=o.name;B[a.name]=a;
  if(o.translation)a.position.fromArray(o.translation);if(o.rotation)a.quaternion.fromArray(o.rotation);if(o.scale)a.scale.fromArray(o.scale);return a;});
for(let i=0;i<bones.length;i++)for(const j of glb.nodes[i].children||[])bones[i].add(bones[j]);r.add(B.root);
const floor=()=>0,groundY=floor,wrSeparate=()=>{},wrSweep=(b,r,x,z)=>{r.position.x=x;r.position.z=z;return true;};
const wrClipIf=()=>{},wrIdleClip=()=>"",wrEase=(t,a=0,b=1)=>clamp((t-a)/(b-a),0,1);
`;
new Function('THREE','assert','glb',body+ext('function rotW(', 'function updRide(').split('\n')[0]+ext('function footVertical(', 'function wrInteract(')
  +ext('function footTrackAim(', 'function footShotOrigin(')+`
for(const hz of [20,60]){
  for(const fast of [false,true]){
    Object.assign(WR,{walkSpeed:0,walkFacing:0});r.position.set(0,0,0);K.gas=true;K.sprint=fast;
    for(let i=0;i<hz*3;i++)wrFootMove(b,r,1/hz);
    assert(fast?r.position.z>20:r.position.z>12,'clear increase in forward progress '+r.position.z);
  }
  WR.walkFacing=WR.walkSpeed=WR.aimYaw=0;r.position.set(0,0,0);r.rotation.set(0,0,0);r.updateMatrixWorld(true);
  const stand=B.Head.getWorldQuaternion(_rq).clone(),root0=r.quaternion.clone();
  const goal=V(0,0,-30),dt=1/hz;
  function tick(){
    for(const [o,q] of WR.aimBase||[])o.quaternion.copy(q);WR.aimBase=null;
    return footTrackAim(b,goal.x,goal.z,dt,true);
  }
  assert(tick()>2.8&&r.quaternion.angleTo(root0)<.2,'rear selection turns gradually, not immediately');
  for(let i=0;i<hz;i++)tick();
  assert(r.quaternion.angleTo(root0)>2.1&&B.Head.getWorldQuaternion(_rq).angleTo(stand)>2.4,'actual pelvis/head face rear selection');
  assert(tick()<.04);
  for(const sign of [-1,1]){
    const restore=()=>{for(const [o,q] of WR.aimBase||[])o.quaternion.copy(q);WR.aimBase=null;};
    restore();r.quaternion.identity();WR.aimYaw=WR.aimShoulder=0;r.updateMatrixWorld(true);
    let last=B.Head.getWorldQuaternion(_rq).clone();
    for(let i=0;i<hz*8;i++){
      const a=sign*i/(hz*8-1)*Math.PI*2.4;
      restore();footTrackAim(b,Math.sin(a)*22,Math.cos(a)*22,dt,true);
      const next=B.Head.getWorldQuaternion(_rq).clone();
      assert(next.angleTo(last)<Math.max(.12,7*dt),'no head flip when crossing rear wrap '+[hz,sign,i,next.angleTo(last)]);last=next;
    }
    for(let i=0;i<hz*2;i++){restore();footTrackAim(b,0,18,dt,false);}
    assert(Math.abs(WR.aimYaw)<.002&&Math.abs(WR.aimShoulder)<.002&&r.quaternion.angleTo(root0)<.012,
           'Q releases full-circle torso and shoulder pose '+[hz,sign,WR.aimYaw,WR.aimShoulder]);
  }
}
console.log('ok: original skeleton rear rotation/full-circle release (both directions, 20/60), faster jog and sprint');
`)(THREE,assert,glb);
