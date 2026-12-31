import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {resolve} from 'node:path';
const T=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const src=fs.readFileSync(process.argv[3]||new URL('../index.html',import.meta.url),'utf8'),base=process.argv[4]?fs.readFileSync(process.argv[4],'utf8'):null;
const ext=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return s.slice(i,j);};
const packed={window:{}};
for(const f of ['cars','people','female','anim2'])vm.runInNewContext(fs.readFileSync(new URL('../m/'+f+'.js',import.meta.url),'utf8'),packed);
const {CARS_B64,PEOPLE_B64,FEMALE_B64}=packed.window;
function glb(base64){
 const d=Buffer.from(base64,'base64'),l=d.readUInt32LE(12);
 const g=JSON.parse(d.subarray(20,20+l));assert.equal(d.toString('ascii',0,4),'glTF');
 g.attr=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
   const [C,B,m]=({5120:[Int8Array,1,'readInt8'],5122:[Int16Array,2,'readInt16LE'],5126:[Float32Array,4,'readFloatLE'],5125:[Uint32Array,4,'readUInt32LE'],5123:[Uint16Array,2,'readUInt16LE'],5121:[Uint8Array,1,'readUInt8']})[a.componentType];
   const o=28+l+(v.byteOffset||0)+(a.byteOffset||0),step=v.byteStride||n*B,out=new C(a.count*n);
   for(let j=0;j<a.count;j++)for(let k=0;k<n;k++)out[j*n+k]=d[m](o+j*step+k*B);
   return new T.BufferAttribute(out,n,!!a.normalized);};return g;
}
function decode(b64){
 const g=glb(b64),ms=g.materials.map(m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1];
   return new T.MeshStandardMaterial({name:m.name||'',color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:c[3],transparent:m.alphaMode==='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide});});
 const attrs={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'};
 const bones=new Set((g.skins||[]).flatMap(s=>s.joints));
 const nd=g.nodes.map((n,i)=>{const o=bones.has(i)?new T.Bone():new T.Group();o.name=n.name||'';
   if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
   if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);
   if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){const gg=new T.BufferGeometry();for(const [a,i] of Object.entries(p.attributes))if(attrs[a])gg.setAttribute(attrs[a],g.attr(i));if(p.indices!==undefined)gg.setIndex(g.attr(p.indices));
     o.add(n.skin===undefined?new T.Mesh(gg,ms[p.material]):new T.SkinnedMesh(gg,ms[p.material]));}return o;});
 g.nodes.forEach((n,i)=>n.children?.forEach(j=>nd[i].add(nd[j])));
 const scene=new T.Group();g.scenes[g.scene||0].nodes.forEach(i=>scene.add(nd[i]));scene.updateMatrixWorld(true);
 const skins=(g.skins||[]).map(s=>{const a=g.attr(s.inverseBindMatrices).array;return new T.Skeleton(s.joints.map(i=>nd[i]),s.joints.map((_,i)=>new T.Matrix4().fromArray(a,i*16)));});
 g.nodes.forEach((n,i)=>{if(n.skin!==undefined)nd[i].children.filter(o=>o.isSkinnedMesh).forEach(o=>o.bind(skins[n.skin],o.matrixWorld));});
 return {scene};
}
function skeletonClone(original){const root=original.clone(true),src=[],dst=[];original.traverse(o=>src.push(o));root.traverse(o=>dst.push(o));
 for(let i=0;i<dst.length;i++)if(dst[i].isSkinnedMesh){const o=src[i],p=dst[i];p.skeleton=new T.Skeleton(o.skeleton.bones.map(b=>dst[src.indexOf(b)]),o.skeleton.boneInverses);p.bind(p.skeleton,o.bindMatrix);}
 return root;
}
const CHR={sc:decode(PEOPLE_B64.body).scene,ready:true,clips:{},hairT:null};
const female=decode(FEMALE_B64.Female).scene;
const clips=[PEOPLE_B64.anim,...Object.values(packed.window).filter(x=>x&&typeof x==='object'&&x.ual1).flatMap(x=>[x.ual1,x.ual2])].filter(Boolean);
for(const b of clips){
 const g=glb(b);for(const a of g.animations||[]){const tracks=[];
   for(const ch of a.channels){const t=ch.target,ss=a.samplers[ch.sampler],n=g.nodes[t.node].name;
     if(t.path==='scale'||n==='root'&&t.path==='translation')continue;
     const rot=t.path==='rotation',K=rot?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
     tracks.push(new K(n+(rot?'.quaternion':'.position'),g.attr(ss.input).array,g.attr(ss.output).array));}
   CHR.clips[a.name]=new T.AnimationClip(a.name,-1,tracks);}
}
const ctx={...T,SkeletonUtils:{clone:skeletonClone}}, prefix=String.raw`
const V=(x,y,z)=>new THREE.Vector3(x,y,z),V3=()=>V(0,0,0),UP=V(0,1,0),scene=new THREE.Scene(),RACE=false,BENCH=false,DN={},
 pick=a=>a[0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),M={},shadowMat=new THREE.MeshBasicMaterial();
const mat=(c,r=.6,m=.2)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
Object.assign(M,{black:mat(0x09090a),glass:mat(0x1c2228,.17,.32),chrome:mat(0x827c74),head:mat(0xe2e4dd),tail:mat(0x994039),tire:mat(0x2a2525)});
const document={createElement:()=>({getContext:()=>null})},policeLivery=()=>{};
`;
function init(s,old=false){
 const f=ext(s,'function rod(', 'function glowSprite(')+ext(s,'function gClone(', '/* bake textures')+
   ext(s,'const VCM=', 'const SKINS=')+ext(s,'function splitCars(', '/* ---- real 3D bike models')+
   ext(s,old?'const CAR_COLS=':'/* ===== 0.35 · parked', '/* ================= city')+
   ext(s,old?'const PEDS=[],PEDROUTES=':'/* ===== 0.35 · civilians','function switchCivilian(')+
   (old?'function civilFootSupport(){}':'');
 return new Function('THREE','CHR','female',prefix+f+String.raw`
   function markCar2(){}// ступень 2 графики здесь не нужна
   pedFemale=female;return {makeCivilian,civilFootSupport,makeCar,carModel,PEDS,
   set:t=>{CARTPL=t;},lod:(c,close)=>detailCarAxles(c,close),trace:typeof carShellTrace==='function'?carShellTrace:null,car:g=>splitCars(g).filter(c=>c.H<2.6),bake:t=>{
     const W=typeof stockCarLens==='function'?stockCarLens('front'):new THREE.MeshBasicMaterial(),
       R=typeof stockCarLens==='function'?stockCarLens('rear'):new THREE.MeshBasicMaterial();
     t.tpl.traverse(o=>{if(o.isMesh){if(o.material.name==='LightW')o.material=W;else if(o.material.name==='LightR')o.material=R;}});
     bakeVC(t.tpl,m=>m===W||m===R);mergeInto(t.body);
     for(const w of t.tpl.children)if(w.userData.driveWheel)for(const g of w.children)mergeInto(g);
     if(typeof packFarCarAxles==='function')packFarCarAxles(t.tpl);
     return t;
   }};`)(ctx,CHR,female);
}
function meshCount(g){let m=0,n=0;function rec(o){if(!o.visible)return;if(o.isMesh){m++;n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}for(const k of o.children)rec(k);}rec(g);return [m,n];}
const next=init(src),prev=base?init(base,true):null;
const cargo=decode(CARS_B64),started=performance.now(),cars=next.car(cargo),artPreparationMs=performance.now()-started;
const old=prev?.car(decode(CARS_B64));
assert.equal(cars.length,10);if(old)assert.equal(old.length,cars.length);
let axialSamples=0,maxRayDifference=0;
const classes=new Set(),modelReport=[],ray=new T.Raycaster(),v=new T.Vector3(),wPos=new T.Vector3(),dr=new T.Vector3();
for(let i=0;i<cars.length;i++){
 const c=cars[i],art=c.art,orig=old?.[i];
 if(orig)assert.deepEqual([c.W,c.L,c.H],[orig.W,orig.L,orig.H],'physics envelope unchanged');
 classes.add(art.userData.cu35.class);assert.equal(art.children.length,3,c.name);
 assert.equal(art.visible,false);
 const sem=art.userData.cu35.probes;
 for(const k of ['grille opening','front bumper','rear bumper','side sill','door pull'])assert(sem[k]?.length>0,c.name+' '+k);
 assert(sem['mirror housing']||sem['factory mirror bezel'],c.name+' side mirror');
 for(const [name,list] of Object.entries(sem))for(const a of list){
   assert(a.every(Number.isFinite),c.name+' '+name);
   v.fromArray(a,0);dr.fromArray(a,3);ray.set(wPos.copy(v).addScaledVector(dr,.04),dr.clone().negate());
   if(name==='mirror measured inset'){assert(sem['mirror housing'].some(m=>Math.hypot(m[0]-a[0],m[1]-a[1],m[2]-a[2])<.104));continue;}
   const q=ray.intersectObject(c.body,true)[0];assert(q&&q.distance<.073,c.name+' '+name+' shell support '+JSON.stringify(a));
 }
 if(next.trace){
   const meshes=[];c.body.traverse(o=>{if(o.isMesh)meshes.push(o);});
   const cut=next.trace(meshes);
   for(const axis of ['x','y','z'])for(const s of [-1,1])for(let u=0;u<7;u++)for(let v0=0;v0<7;v0++){
     const x=axis==='x'?c.W+1:axis==='y'?c.H+1:c.L+1,
       a=axis==='x'?c.H*(u+.17)/7:c.W*(2*(u+.173)/7-1),
       b=axis==='z'?c.H*(v0+.117)/7:c.L*(2*(v0+.19)/7-1);
     const p=axis==='x'?new T.Vector3(s*x,a,b):axis==='y'?new T.Vector3(a,s*x,b):new T.Vector3(a,b,s*x),
       d=new T.Vector3(axis==='x'?-s:0,axis==='y'?-s:0,axis==='z'?-s:0);
     ray.set(p,d);const before=ray.intersectObjects(meshes,false)[0],aft=cut(axis,s,a,b,x);
     assert.equal(Boolean(aft),Boolean(before),c.name+' '+axis+' visibility');
     if(aft){
       const dif=aft.p.distanceTo(before.point);maxRayDifference=Math.max(maxRayDifference,dif);
       assert(dif<1e-7,c.name+' '+axis+' '+dif);}
     axialSamples++;
   }
 }
 assert(!art.getObjectByName('ServiceCarOnly'));
 let wheels=c.tpl.children.filter(o=>o.userData.driveWheel);
 assert.equal(wheels.length,4,c.name);
 assert.equal(wheels.filter(w=>w.position.z>0).length,2);
 assert.equal(wheels.filter(w=>w.position.x>0).length,2);
 let maximum=0;
 for(const w of wheels){
   const spin=w.children[0],nodes=[];
   spin.traverse(o=>{if(o.isMesh&&o.material.name==='Rubber')nodes.push(o);else if(o.isMesh)assert(!/^(Plastic|CarPaint\.011)$/.test(o.material.name),'caliper/knuckle is fixed: '+c.name);});
   assert(nodes.length===1);
   c.tpl.updateMatrixWorld(true);const inv=w.matrixWorld.clone().invert(),o=nodes[0],p=o.geometry.attributes.position;
   const pairs=[];for(let q=0;q<p.count;q++){v.fromBufferAttribute(p,q).applyMatrix4(o.matrixWorld).applyMatrix4(inv);pairs.push([v.x,v.z]);}
   let xx=0,xz=0,zz=0;for(const [x,z] of pairs){xx+=x*x;xz+=x*z;zz+=z*z;}
   const mx=.5*Math.atan2(2*xz,xx-zz),d=Math.abs(Math.PI*.5-Math.abs(mx));maximum=Math.max(maximum,d);assert(d<.013,c.name+' axle rest yaw '+d);
   const zero=w.children[1]?.quaternion.clone();for(let j=0;j<36;j++){w.rotation.y=j%2?.18:-.16;spin.rotation.x=j*Math.PI/18;c.tpl.updateMatrixWorld(true);
     if(zero)assert.equal(w.children[1].quaternion.angleTo(zero),0);
     assert(w.matrixWorld.elements.every(Number.isFinite));}
   w.rotation.y=0;spin.rotation.x=0;
 }
 next.bake(c);if(orig)old[i]=prev.bake(orig);art.visible=true;
 const cost=meshCount(art);assert(cost[0]===3&&cost[1]<2800,c.name+' '+JSON.stringify(cost));art.visible=false;
 modelReport.push({name:c.name,k:art.userData.cu35.class,detail:cost,features:Object.keys(sem).length,axleError:maximum,base:orig?meshCount(orig.tpl):null,far:meshCount(c.tpl)});
}
assert(classes.has('sedan')&&classes.size>=2,[...classes]);
const originalPool=prev?[0,1,2,3,4,5].map(n=>prev.makeCivilian(n)):null;
const people=[],faces=new Set();assert(CHR.clips.Walk_Loop);
for(let n=0;n<6;n++){
 const q=next.makeCivilian(n),r=q.root;assert.equal(q.type,n%2?'female':'male');assert(q.body&&q.trim&&q.head&&r.getObjectByName('Civilian:hair-cap/'+q.v.cut));
 assert(!q.body.material.map&&q.body.material.transparent===false);assert(!r.getObjectByName('IRON CONVOY'));assert(q.lowestSoles.every(l=>l.length>3));
 const b=q.body.geometry.attributes.position,key=[];
 for(let i=0;i<b.count;i++)if(b.getY(i)>1.6&&b.getZ(i)>.05)key.push([b.getX(i),b.getZ(i)]);
 faces.add(JSON.stringify(key));q.trim.visible=true;const close=meshCount(r);q.trim.visible=false;const far=meshCount(r);
 assert(close[0]===far[0]+1&&close[1]-far[1]>85&&close[1]-far[1]<640);
 let peak=0;const mix=new T.AnimationMixer(r),ped={model:q},a=mix.clipAction(CHR.clips.Walk_Loop);a.play();r.position.set(22,2,-8);
 for(let i=0;i<90;i++){
   mix.update(1/60);next.civilFootSupport(ped,1/60,2);r.updateMatrixWorld(true);
   let low=Infinity;
   for(const j of q.lowestSoles.flat()){q.body.getVertexPosition(j,v);q.body.localToWorld(v);low=Math.min(low,v.y);}
   peak=Math.max(Math.abs(low-2),peak);
 }assert(peak<.035,q.wear+' soles dev '+peak);
 people.push({wear:q.wear,native:q.type,close,far,old:originalPool?meshCount(originalPool[n].root):null,solePeak:peak});
}
assert.equal(faces.size,6);
for(const k of ['sedan','pickup','van']){
 const c=next.makeCar(k,0x676a73,true);assert(c.art&&c.wheels.length===4&&c.art.children.length===3);
 assert.equal(c.art.userData.cu35.class,k);assert(!c.g.getObjectByName('ServiceCarOnly'));
}
next.set(cars);
const pool=[...Array(12).keys()].map(()=>next.makeCar('sedan',0x505366,true));
for(const c of pool)assert(c.art&&c.art.visible===false&&c.wheels.length===4);
const crowded=pool.reduce((a,c,i)=>{
   next.lod(c,false);const [m,n]=meshCount(c.g);a.far[0]+=m;a.far[1]+=n;
   assert(c.farAxles.visible&&c.wheels.every(w=>!w.visible));
   next.lod(c,i<8);if(i<5)c.art.visible=true;
   const [x,y]=meshCount(c.g);a.near[0]+=x;a.near[1]+=y;c.art.visible=false;return a;},{near:[0,0],far:[0,0]});
assert(crowded.near[0]-crowded.far[0]<=94);assert(crowded.near[1]-crowded.far[1]<14000);
assert.equal(pool.slice(0,5).reduce((v,c)=>v+c.art.children.length,0),15);
console.log(JSON.stringify({axialSamples,maxRayDifference,artPreparationMs,modelReport,people,trafficBudget:crowded},null,2));
