/* Герой пешком без браузера: стопа не скользит, колени и локти гнутся правильно, ствол смотрит в цель и не проходит сквозь тело.
   node tools/foot-051-test.mjs t186/package/build/three.core.js */
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {resolve} from 'node:path';
import {makeFoot8} from '../gfx/foot8.js';
const THREE=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const w={};for(const f of ['people','anim2','anim3'])vm.runInNewContext(fs.readFileSync(new URL('../m/'+f+'.js',import.meta.url),'utf8'),{window:w});
assert(fs.statSync(new URL('../m/anim3.js',import.meta.url)).size<1e6,'m/anim3.js до 1 МБ');
const glb=s=>{const b=Buffer.from(s,'base64'),n=b.readUInt32LE(12);return [JSON.parse(b.subarray(20,20+n)),b.subarray(28+n)];};
const clips={},load=s=>{const [j,B]=glb(s),acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],c={SCALAR:1,VEC3:3,VEC4:4}[a.type],o=(v.byteOffset||0)+(a.byteOffset||0),r=new Float32Array(a.count*c);
    for(let k=0;k<r.length;k++)r[k]=a.componentType===5126?B.readFloatLE(o+k*4):a.componentType===5122?B.readInt16LE(o+k*2)/32767:B.readInt8(o+k)/127;return r;};
  for(const a of j.animations){const t=[];for(const c of a.channels){const s=a.samplers[c.sampler],p=c.target.path;if(p==='scale')continue;const n=j.nodes[c.target.node].name;t.push(p==='rotation'?new THREE.QuaternionKeyframeTrack(n+'.quaternion',acc(s.input),acc(s.output)):new THREE.VectorKeyframeTrack(n+'.position',acc(s.input),acc(s.output)));}
    clips[a.name]=new THREE.AnimationClip(a.name,-1,t);}};
load(w.PEOPLE_B64.anim);load(w.ANIM2_B64.ual1);
const [pj]=glb(w.PEOPLE_B64.body),root=new THREE.Group(),B={},bs=pj.nodes.map(o=>{const a=new THREE.Bone();a.name=o.name;B[o.name]??=a;if(o.translation)a.position.fromArray(o.translation);if(o.rotation)a.quaternion.fromArray(o.rotation);return a;});
pj.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>bs[i].add(bs[c])));root.add(B.root);
const base=[];root.traverse(o=>{if(o.isBone)base.push([o,o.quaternion.clone(),o.position.clone()]);});
let ground=()=>0;const F=makeFoot8({THREE,ANIM3:w.ANIM3,clips,ch:{root,B,base},ground:(x,z)=>ground(x,z)});assert(F,'модуль собрался');
const V=n=>B[n].getWorldPosition(new THREE.Vector3());
function run(name,{hz=60,sec=3,dir=0,v=0,aim=null,crouch=false,jump=false,flat=2,ev=null}){
  F.enter(0,0);const dt=1/hz,p=root.position.set(0,ground(0,0),0),L=[{},{}];let slide=0,knee=1,elbow=1,err=0,gap=9,sp=0,aw=0,air=false,vert=0,steps=0,first=null,y0=p.y;const h0=()=>V('ball_l').y;
  for(let i=0;i<sec*hz;i++){const t=i*dt;sp+=(v-sp)*(1-Math.exp(-dt*9));const x0=p.x,z0=p.z;p.x+=Math.sin(dir)*sp*dt;p.z+=Math.cos(dir)*sp*dt;ev&&ev(i,t);
    let landV=0;if(jump&&i===Math.round(1.2*hz)){vert=4.95;air=true;}if(air){vert-=12.5*dt;p.y+=vert*dt;if(p.y<=ground(p.x,p.z)){landV=vert;air=false;vert=0;}}if(!air)p.y=ground(p.x,p.z);
    aw=Math.max(0,Math.min(1,aw+(aim?dt*11.5:-dt*4.6)));const T=aim?aim(p):{x:p.x,y:1.4,z:p.z+40};
    F.restore();const yaw=F.step(dt,{x:p.x,y:p.y,z:p.z,scale:1,vx:(p.x-x0)/dt,vz:(p.z-z0)/dt,faceYaw:v?dir:0,crouch,air,vert,landV,aimW:aw,aiming:!!aim,aimYaw:Math.atan2(T.x-p.x,T.z-p.z),target:T});
    root.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);root.updateMatrixWorld(true);if(first==null&&v&&F.m>.05)first=t;if(t<.3)continue;
    for(const o of base)assert(Number.isFinite(o[0].quaternion.x+o[0].quaternion.w),name+': NaN');
    for(let s=0;s<2;s++){const n=s?'r':'l',b=V('ball_'+n),c=L[s];if(F.feet[s].lock){if(!c.on){c.on=true;c.b=b;steps++;}slide=Math.max(slide,Math.hypot(b.x-c.b.x,b.z-c.b.z));}else c.on=false;
      const A=V('thigh_'+n),K=V('calf_'+n),C=V('foot_'+n),u=K.clone().sub(A.clone().add(C).multiplyScalar(.5));knee=Math.min(knee,u.x*Math.sin(yaw)+u.z*Math.cos(yaw));
      if(aim&&aw>=1&&F.gap<.05){const q=V('upperarm_'+n),e=V('lowerarm_'+n),h=V('hand_'+n);elbow=Math.min(elbow,q.clone().add(h).multiplyScalar(.5).y-e.y);}}
    if(aim&&aw>=1&&!F.act){const m=new THREE.Vector3(...F.muzzle),g=new THREE.Vector3(...F.gun.p),d=m.clone().sub(g).normalize();err=Math.max(err,F.rec>.4?Math.acos(Math.min(1,d.dot(new THREE.Vector3(T.x,T.y,T.z).sub(m).normalize())))*57.3:0);
      const a=V('pelvis'),b=V('Head');for(const q of [g,m]){const ab=b.clone().sub(a),k=Math.max(0,Math.min(1,q.clone().sub(a).dot(ab)/ab.lengthSq()));gap=Math.min(gap,q.distanceTo(a.clone().addScaledVector(ab,k)));}}}
  console.log(name.padEnd(26),hz+' Гц','сдвиг',(slide*100).toFixed(1),'см · опор',steps,'· колено',(knee*100).toFixed(0),aim?'см · локоть ниже линии '+(elbow*100).toFixed(0)+' см · ствол мимо '+err.toFixed(2)+'° · от тела '+(gap*100).toFixed(0)+' см':'см',first!=null?'· ноги пошли через '+first.toFixed(3)+' с':'');
  assert(slide<.02||flat>2,name+': стопа скользит '+slide);assert(knee>-.005,name+': колено назад '+knee);if(aim){assert(elbow>-.02,name+': локоть вверх');assert(err<1,name+': ствол мимо цели');assert(gap>.22,name+': пистолет в теле '+gap);}if(first!=null)assert(first<=.1,name+': поздний старт');}
const front=p=>({x:p.x*.2,y:1.45,z:p.z+40});
for(const hz of [30,60]){run('стойка',{hz});run('шаг',{hz,v:1.35});run('бег',{hz,v:4.35});run('спринт',{hz,v:7.25});run('присед, шаг',{hz,v:1.83,crouch:true});run('прыжок',{hz,jump:true});run('прыжок на бегу',{hz,v:4.35,jump:true});
  run('стрельба на бегу',{hz,v:4.35,aim:front,ev:i=>{if(i%8===0)F.shot();}});run('назад спиной',{hz,v:2.96,dir:Math.PI,aim:front});assert(F.back,'назад при прицеле отходит спиной');run('вбок',{hz,v:4.35,dir:Math.PI/2,aim:front});run('вбок вправо',{hz,v:4.35,dir:-Math.PI/2,aim:front});run('наискосок назад',{hz,v:4.35,dir:2.3,aim:front});
  run('вверх',{hz,aim:p=>({x:p.x,y:12,z:p.z+12})});run('вниз',{hz,aim:p=>({x:p.x,y:-.6,z:p.z+2.6})});run('присед, стрельба',{hz,crouch:true,aim:front});run('перезарядка на бегу',{hz,v:4.35,ev:i=>{if(i===hz)F.start('Pistol_Reload',{rate:1.18,fin:.09,fout:.2});}});}
{const top=()=>V('Head').y;run('рост',{});const a=top();run('рост в приседе',{crouch:true});assert(a-top()>.35,'силуэт ниже');}
ground=(x,z)=>z>5.2?.3:0;run('бордюр на бегу',{v:4.35,flat:3});ground=(x,z)=>z*.12;run('склон',{v:4.35,flat:3});
console.log('ok: герой пешком 0.51');
