import fs from 'node:fs';import {resolve} from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
if(!process.argv[2])throw new Error('Pass the path to the existing Three.js r186 module');
const runtimePath=resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const src=fs.readFileSync(process.argv[3]||'index.html','utf8');
const runtime=fs.readFileSync(runtimePath);
const THREE=await import('data:text/javascript;base64,'+runtime.toString('base64'));
const rig=fs.readFileSync('m/people.js','utf8'),vid=fs.readFileSync('m/anim2.js','utf8');
function glb(s,n){
 const d=Buffer.from(s.split(n+':"')[1].split('"')[0],'base64'),l=d.readUInt32LE(12);
 const g=JSON.parse(d.subarray(20,20+l).toString());
 g.values=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],o=d.byteOffset+28+l+(v.byteOffset||0)+(a.byteOffset||0);
 const t=({5126:Float32Array,5123:Uint16Array,5121:Uint8Array,5125:Uint32Array})[a.componentType];
 const z=new t(d.buffer,o,a.count*({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type]));return z};
 return g}
const body=glb(rig,'body'),clips={};
for(const g of [glb(rig,'anim'),glb(vid,'ual1'),glb(vid,'ual2')])for(const a of g.animations){
 const tracks=[];for(const ch of a.channels){
 const sam=a.samplers[ch.sampler],t=ch.target,n=g.nodes[t.node].name,p=({translation:'position',rotation:'quaternion',scale:'scale'})[t.path];
 if(g.animations!==undefined&&(p==='scale'||n==='root'&&p==='position')&&a.name!=='Driving_Loop')continue;
 const C=p==='quaternion'?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;
 const times=g.values(sam.input),vv=g.values(sam.output);if(times.some((v,i)=>i&&v<=times[i-1]))continue;
 tracks.push(new C(n+'.'+p,times,vv))}clips[a.name]=new THREE.AnimationClip(a.name,-1,tracks)}
const extract=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const setup=extract('function penetration(','function unstick(')+extract('const _qa=new THREE.Quaternion','/* ===== traffic car pack')+extract('const MODEL_DEFS=','const STYLE_MODELS=')+extract('function gripOf','function buildTpl')+extract('/* ================= physics ================= */','function steerTo(')+extract('function bootMaterial','function makeCharacter(')+extract('const WR={','function updArms')+extract('function updArms','function muzzle(')+extract('const HEADL=[]','const PISTOL_G=')+extract('const wrapA=','\n');
let n=0;
const env=String.raw`const RACE=false,P=60,B=44,club={members:[]},enemies=[],DN={lamp:.5},PISTOL_G=new THREE.Group(),CHR={clips},gunMesh9=b=>{if(!b.pistol){b.pistol=PISTOL_G.clone();scene.add(b.pistol);}return b.pistol;},V=(x,y,z)=>new THREE.Vector3(x,y,z),V3=()=>V(0,0,0),UP=V(0,1,0),scene=new THREE.Scene(),K={},camera={position:V(0,0,0)},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[0],onWalk=()=>false,LIM=217,WOODS={entry:-213},edgeDepth=()=>0,terrainHeight=()=>0,terrainCross=()=>true,inRiver=()=>false,rects=new Map(),blocked=(x,z,m=.6)=>world.some(([axis,h])=>(axis==='x'?x:z)+m>=h),toast=()=>{},damagePlayer=()=>{},emit=()=>{},smokeP=0,rnd=(x,y)=>(x+y)/2;let shake=0,T=0,world=[],crashCd=0;`;
const test=String.raw`
function sample(key,dt,dir,wall=false,tier=dir===0?'park':'split'){world=[];rects.clear();
 const b={root:new THREE.Group(),lean:new THREE.Group(),seed:1,hg:new THREE.Mesh(),wheels:[],speed:0,steer:0,x:1,y:0,z:2,h:.61,vh:.61};player=b;BIKES[0]=b;scene.add(b.root);b.root.add(b.lean);
 const d=MODEL_DEFS[key],P=b.posture={seatY:d.seatY,seatZ:d.seatZ,footY:d.footY,footZ:d.footZ,bar:d.bar,grip:gripOf(d)};
 const c=new THREE.Group(),B={},ch=b.ch={root:c,B,base:[]};b.bar=new THREE.Group();b.bar.position.set(0,...d.bar);b.lean.add(b.bar);
 const bones=body.nodes.map((o,i)=>{if(i>64)return null;const a=new THREE.Bone();a.name=o.name;B[o.name]=a;
 if(o.translation)a.position.fromArray(o.translation);if(o.rotation)a.quaternion.fromArray(o.rotation);
 if(o.scale)a.scale.fromArray(o.scale);return a});
 for(const [i,o]of body.nodes.entries())if(bones[i])for(const j of o.children||[])bones[i].add(bones[j]);c.add(B.root);
 const mix=new THREE.AnimationMixer(c);mix.clipAction(clips.Driving_Loop).play();mix.update(.5);
 for(const o of Object.values(B))ch.base.push([o,o.quaternion.clone(),o.position.clone()]);
 const pv=B.pelvis.getWorldPosition(V3()),k=1.15;c.scale.setScalar(k);c.position.set(-pv.x*k,d.seatY+.1-pv.y*k,d.seatZ+.05-pv.z*k);b.lean.add(c);
 const sk={bones:Object.values(B)},shoes=bootGeometry(sk);
 assert(shoes.attributes.position.count===352);
 const cloud=shoes.attributes.position, normal=shoes.attributes.normal;
 assert(cloud.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
 function pos(sd){return b.root.worldToLocal(B[sd].getWorldPosition(V3()))}
 syncBike(b,dt);poseRider(b);
 const rows=[],moves=[];let old=V3(),max=0,bend=0;
 let stage=false;const tick=()=>{T+=dt;if(stage&&WR.on){if(b.fallen&&WR.ph!=='lift')stepFallenBike(b,dt);else b.speed*=Math.exp(-8*dt);}syncBike(b,dt);updWreck(dt);updRide(dt);updArms(dt);updLegs(dt);updHeadlights(dt);assert(HEADL[0].target.position.toArray().every(Number.isFinite));
 c.updateMatrixWorld(true);for(const o of Object.values(B))assert(o.matrixWorld.elements.every(Number.isFinite),'non finite '+o.name);
 };
 for(let i=0;i<1/dt;i++)tick();
 const riderRoot=()=>c.position.clone();
 const validateGrip=sd=>B['hand_'+sd].getWorldPosition(V3()).distanceTo(gripFrame(b,sd).wrist);
 let gripErr=0;
 for(let i=0;i<3/dt;i++){b.speed=i*dt<1.5?i*dt*14:Math.max(0,21-(i*dt-1.5)*23);b.steer=Math.sin(i*dt*4);tick();{let ss=validateGrip('l')>=validateGrip('r')?'l':'r',e=validateGrip(ss);if(e>gripErr){gripErr=e;b.peek=[ss,b.speed,b.steer,gripFrame(b,ss).wrist.toArray(),B['upperarm_'+ss].getWorldPosition(V3()).toArray(),B['lowerarm_'+ss].getWorldPosition(V3()).distanceTo(B['upperarm_'+ss].getWorldPosition(V3()))+B['hand_'+ss].getWorldPosition(V3()).distanceTo(B['lowerarm_'+ss].getWorldPosition(V3()))];}}}
 b.steer=b.speed=0;
 for(let i=0;i<1/dt;i++){b.aimT=.08;const a=b.h+Math.PI+Math.sin(i*dt*20)*.058;b.aimP=[b.x+Math.sin(a)*8,b.z+Math.cos(a)*8];tick();if(i===0)b.firstSide=Math.sign(b.rTurn);assert(Math.sign(b.rTurn)===b.firstSide);}
 for(let i=0;i<1.7/dt;i++)tick();assert(b.aimW===0&&!b.pistol.visible);
 if(dir===0){startDismount(true);}else{
   if(wall){world=[['z',b.z+1.85]];rects.set('0,0',[[-18,18,b.z+1.85,18]]);}
   const hit=contactOf(0,-1,dir*2,tier==='together'?9:18);
   assert(startWreck(hit));assert.equal(WR.ph,tier==='together'?'together':'fly');b.fallDir=dir;b.lz=dir*1.45;}
 stage=true;
 assert(WR.on);
 let prev='',idle=0,handoff=0,autoReady=0;
 const marker=()=>['pelvis','Head','hand_l','hand_r','calf_l','calf_r','foot_l','foot_r','ball_l','ball_r'].map(k=>pos(k));
 let last=marker(),lastphase='',worst=[],clearance=Infinity,total=0;let j=0;let wT=[],liftNear=0,liftFar=0,liftBest=Infinity,liftSeen=0;
 while(WR.on&&j<19/dt){if(WR.ph==='ready'&&(idle+=dt)>.3){assert(wrCanMount(b),'ready means stood upright'); if(!dir)K.gas=true;}tick();j++;
 if(dir&&WR.ph==='lift'&&WR.t/REC29.lift>=.312&&WR.t/REC29.lift<=.56&&WR.liftGripError){const n=WR.side>0?'l':'r',f=n==='l'?'r':'l';liftNear=Math.max(liftNear,WR.liftGripError[n]);liftFar=Math.max(liftFar,WR.liftGripError[f]);liftBest=Math.min(liftBest,WR.liftGripError[n],WR.liftGripError[f]);liftSeen++;}
 if(j%Math.ceil(.5/dt)===0)wT.push([WR.ph,WR.t,b.ch.root.position.toArray(),b.fallDir,b.lean.rotation.z]);let now=marker(),values=now.map(v=>v.toArray().map(x=>+x.toFixed(3)));
 if(['mount','off','lift'].includes(lastphase)){let e=now.map((v,i)=>v.distanceTo(last[i]));const mx=Math.max(...e);moves.push([WR.ph,WR.t,mx,e.indexOf(mx)]);if(mx>max){max=mx;worst=[WR.ph,WR.t.toFixed(3),e.indexOf(mx),values[e.indexOf(mx)],last[e.indexOf(mx)].toArray().map(x=>x.toFixed(3))]}}
 if(WR.ph==='off'||WR.ph==='mount'){const foot=now[WR.side===1?7:6];if(Math.abs(foot.x)<.13&&Math.abs(foot.z-P.seatZ)<.22){if(foot.y-P.seatY<clearance&&foot.y-P.seatY<.10) console.log('LOW',key,dir,WR.ph,WR.t.toFixed(2),foot.toArray().map(v=>v.toFixed(2)), 'side',WR.side,'out',b.root.worldToLocal(WR.out.p.clone()).toArray(),'actor',b.root.worldToLocal(riderRoot()).toArray(),'L', now[6].toArray(),'R',now[7].toArray());clearance=Math.min(clearance,foot.y-P.seatY);}}
 if(j%Math.ceil(.105/dt)===0||WR.ph!==lastphase)rows.push([WR.ph,+WR.t.toFixed(3),values]);
 if(dir&&WR.ph==='ready')autoReady++;if(dir&&lastphase==='lift'&&WR.ph==='mount'){handoff++;assert(now[0].distanceTo(last[0])<.18,'continuous pelvis at handoff');}last=now;lastphase=WR.ph;
 }
 if(dir){assert(liftSeen>=6&&liftBest<.05,'at least one hand reaches its anchored point during the hold: '+[key,dir,liftBest]);assert.equal(autoReady,0,'no idle/ready interruption after crash');assert.equal(handoff,1,'single lift-to-saddle sequence');}if(WR.on){console.log('STUCK',key,dir,wT.slice(-6));}if(dir){assert(!WR.on&&!b.fallen&&Math.abs(b.lean.rotation.z)<.046,'mount requires actual upright bike');const q=[b.x,b.z,b.h];for(let i=0;i<Math.ceil(.4/dt);i++){stepPlayerDrive(b,{gas:true,right:true},dt);syncBike(b,dt);}
 assert(Math.hypot(q[0]-b.x,q[1]-b.z)>.26,'W moves bike after attaching');
 assert(Math.abs(b.h-q[2])>.035,'steer moves after attaching');
 assert(hullHits(b,b.x,b.z,b.lean.rotation.z)===0,'no clipped hull near wall');b.speed=0;b.steer=0;}
 assert(!WR.on&&c.parent===b.lean&&!b.offBike&&b.manualLean===undefined,'reattach');K.gas=false;WR.ph='';
 for(let i=0;i<.5/dt;i++)tick();
 assert(Math.abs(b.lean.rotation.z)<.04,'lean reset');
 const res={timeSec:+(j*dt).toFixed(3),key,dir,hz:Math.round(1/dt),max:+max.toFixed(3),worst,clearance:+clearance.toFixed(3),gripErr:+gripErr.toFixed(3),wall,tier,liftNear:+liftNear.toFixed(3),liftFar:+liftFar.toFixed(3),liftBest:+liftBest.toFixed(3),liftSeen};
 console.log(JSON.stringify({...res,transfer:+Math.max(...moves.filter(v=>v[0]==='mount'||v[0]==='off').map(v=>v[2])).toFixed(3)}));
 assert(clearance>.065,'swing boot clears the saddle');scene.remove(b.root);
}
for(const key of ['seventy2','electra','chopper','iron883','fatboy'])for(const hz of [60,20])for(const dir of [0,-1,1])sample(key,1/hz,dir);
for(const hz of [60,20])for(const side of [-1,1])for(const tier of ['together','split'])sample('seventy2',1/hz,side,true,tier);
`;
const BK=await import('../gfx/bikes.js');
try{new Function("THREE","body","clips","assert","fs",...Object.keys(BK),env+'let player;const BIKES=[];'+setup+test)(THREE,body,clips,assert,fs,...Object.values(BK))}catch(e){console.error(e.message,e.stack.split('\n').map(x=>x.slice(0,110)).slice(0,5));process.exitCode=1}
