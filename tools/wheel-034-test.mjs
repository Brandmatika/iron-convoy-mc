import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {resolve} from 'node:path';
const raw=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const path=process.argv[3]||new URL('../index.html',import.meta.url);
const html=fs.readFileSync(path,'utf8'),ext=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const c={window:{}};for(const f of ['models','police_lite'])vm.runInNewContext(fs.readFileSync(new URL('../m/'+f+'.js',import.meta.url),'utf8'),c);
const packed={...c.window.BIKE_GLB,police:c.window.POLICE_LITE_B64.police_bike};
function decode(b64,THREE){
 const d=Buffer.from(b64,'base64'),l=d.readUInt32LE(12),g=JSON.parse(d.subarray(20,20+l));assert(d.toString('ascii',0,4)==='glTF');
 const attr=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
   const [C,B,m]=({5126:[Float32Array,4,'readFloatLE'],5125:[Uint32Array,4,'readUInt32LE'],5123:[Uint16Array,2,'readUInt16LE'],5121:[Uint8Array,1,'readUInt8']})[a.componentType];
   const o=28+l+(v.byteOffset||0)+(a.byteOffset||0),step=v.byteStride||n*B,out=new C(a.count*n);
   for(let j=0;j<a.count;j++)for(let k=0;k<n;k++)out[j*n+k]=d[m](o+j*step+k*B);
   return new THREE.BufferAttribute(out,n,!!a.normalized);};
 const ms=g.materials.map(m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1];
   return new THREE.MeshStandardMaterial({name:m.name||'',color:new THREE.Color(c[0],c[1],c[2]),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:c[3],transparent:m.alphaMode==='BLEND',side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});});
 const attrs={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'};
 const nd=g.nodes.map(n=>{const o=new THREE.Group();o.name=n.name||'';
   if(n.matrix)new THREE.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
   if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);
   if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){const gg=new THREE.BufferGeometry();
     for(const [a,i] of Object.entries(p.attributes))if(attrs[a])gg.setAttribute(attrs[a],attr(i));if(p.indices!==undefined)gg.setIndex(attr(p.indices));o.add(new THREE.Mesh(gg,ms[p.material]||ms[0]));}return o;});
 g.nodes.forEach((n,i)=>n.children?.forEach(k=>nd[i].add(nd[k])));
 const scene=new THREE.Group();g.scenes[g.scene||0].nodes.forEach(i=>scene.add(nd[i]));return {scene};
}
const helper=`const V=(x,y,z)=>new THREE.Vector3(x,y,z),V3=()=>V(0,0,0),UP=V(0,1,0);
const M={chrome:new THREE.MeshStandardMaterial(),black:new THREE.MeshStandardMaterial()},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};`;
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const BK=await import('../gfx/bikes.js');
const source=helper+ext('function rod(', 'function glowSprite(')+ext('function gClone(', '/* bake textures')+ext('const VCM=', 'const STY=').slice(0,ext('const VCM=', 'const STY=').indexOf('function riderOpts('))+ext('const MODEL_DEFS=', 'function makeBody(')+ext('function modelBody(', 'function setBody(');
const physics=`const MOUNTAIN=false,T=0,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),solidRoll=(_b,w)=>w,
wrEase=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),fallenY=()=>0;
const terrainHeight=()=>0,curbSupport=(x,z,r)=>z>.2?.13:0;`+ext('function axlePose(', '// Опоры опрокинутого')+ext('function syncBike(', 'function stepPlayerDrive(');
const call=new Function('THREE',...Object.keys(BK),source+physics+`return {syncBike,bindNativeFork038,updateNativeFork038,model:(key,g)=>{const d=MODEL_DEFS[key];MODELS[key]={tpl:buildTpl(g,d)};return [modelBody(key,0x47494a),modelBody(key,0x503227),d];}};`)(raw,...Object.values(BK));
const report=[];
const v=()=>new raw.Vector3();
function poseTuple(g){g.updateWorldMatrix(true,false);return g.matrixWorld.elements.slice();}
function gap(a,b){return Math.max(...a.map((x,i)=>Math.abs(x-b[i])));}
for(const [name,data] of Object.entries(packed)){
 const [a,b,d]=call.model(name,decode(data,raw));
 if(d.weld)for(const [y,z] of [d.wf,d.wr]){let lo=9,far=0;for(const o of [...a.body.children,...a.wheels.flatMap((w,i)=>w.children)]){if(!o.isMesh)continue;const w=o.parent.userData.wheel?o.parent.position:{y:0,z:0},p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const Y=p.getY(i)+w.y,Z=p.getZ(i)+w.z;if(Math.abs(Z-z)<.05)lo=Math.min(lo,Y);if(Y<.3&&Math.abs(Z-z)<.5)far=Math.max(far,Math.abs(Z-z));}}if(process.env.V)console.log('слиток: низ шины',lo.toFixed(3),'полудлина',far.toFixed(3));}
 const audit=a.body.userData.partAudit;assert(audit&&audit.source>3000&&audit.kept>1000&&audit.rotating[0]>300&&audit.rotating[1]>300);
 assert.equal(audit.source,audit.kept+audit.trimmed+audit.rotating[0]+audit.rotating[1],name+' каждый исходный треугольник стоит на раме, крутится с колесом или намеренно срезан');
 const fixed=a.body.children.filter(o=>o.userData.fixedAxle).sort((x,y)=>x.userData.fixedAxle-y.userData.fixedAxle);
 assert.equal(a.wheels.length,2);assert.equal(fixed.length,2);assert(fixed[0].children.length<=2&&fixed[1].children.length<=1,'batched hardware per axle');
 assert(a.wheels[0]!==b.wheels[0]&&a.wheels[1]!==b.wheels[1],'each actor owns its suspension and steering transforms');
 const axles=[];
 for(let i=0;i<2;i++){
   const w=a.wheels[i],f=fixed[i],R=w.userData.r;
   assert(w.userData.certifiedRotor&&f.parent===w.parent&&!f.parent?.userData.wheel);
   assert(w.children.length>=1&&w.children.length<=2&&w.children.every(o=>o.isMesh&&o.userData.domain==='stock-rotor'));
   const points=[];
   for(const m of w.children){
     const p=m.geometry.attributes.position;
     for(let i=0;i<p.count;i++)if(Math.hypot(p.getY(i),p.getZ(i))>R*.978)points.push([p.getX(i),p.getY(i),p.getZ(i)]);
   }
   assert(points.length>80,'measurable solid tire surface');
   let mq=0,centerErr=0,fixedErr=0,axialErr=0,prMin=1e9,prMax=0;
   for(const [yaw,lean,pitch] of [[0,0,0],[.73,-.31,.1],[-2.1,.42,-.16],[3.0,.09,.28]]){
     a.body.position.set(13.4,4.25,-7.72);a.body.rotation.set(pitch,yaw,lean,'YXZ');
     for(const steer of (i?[0]:[-.217,0,.19])){
       w.rotation.set(0,steer,0,'YXZ');f.rotation.set(0,steer,0,'YXZ');
       const baseline=poseTuple(f),origin=f.getWorldPosition(v()),axis=new raw.Vector3(1,0,0).transformDirection(f.matrixWorld),ground=new raw.Vector3(0,1,0).transformDirection(f.matrixWorld);
       for(let k=0;k<36;k++){
         w.rotation.x=k*Math.PI/18;w.updateWorldMatrix(true,true);
         const actualAxis=new raw.Vector3(1,0,0).transformDirection(w.matrixWorld),center=w.getWorldPosition(v());
         mq=Math.max(mq,actualAxis.distanceTo(axis));centerErr=Math.max(centerErr,center.distanceTo(origin));
         fixedErr=Math.max(fixedErr,gap(poseTuple(f),baseline));
         let low=Infinity;
         for(let j=0;j<points.length;j+=2){
           const p=v().fromArray(points[j]).applyMatrix4(w.matrixWorld).sub(origin);
           axialErr=Math.max(axialErr,Math.abs(p.dot(axis)-points[j][0]));
           low=Math.min(low,p.dot(ground));
         }
         prMin=Math.min(prMin,-low);prMax=Math.max(prMax,-low);
       }
     }}
   assert(mq<1e-10&&centerErr<1e-10&&fixedErr<1e-10&&axialErr<1e-10,name+' arbitrary-pose axle runout and stationary fork/caliper');
   if(!d.weld)assert(prMax-prMin<R*.034&&prMin>R*.955,'tire stays circular under rotation '+[name,i,prMin,prMax,R]);
   assert(!b.wheels[i].rotation.y&&Math.abs(b.wheels[i].rotation.x)<1e-10);
   axles.push([i,+axialErr.toExponential(2),+(prMax-prMin).toFixed(5)]);
 }
 const q={x:0,z:0,speed:8,h:.4,vh:.4,steer:.89,root:new raw.Group(),lean:new raw.Group(),wheels:b.wheels,
    wheelR:b.wheels.map(w=>w.userData.r),fixedAxles:b.body.children.filter(o=>o.userData.fixedAxle).sort((a,b)=>a.userData.fixedAxle-b.userData.fixedAxle),seed:1,
    bar:b.body.children.find(o=>o.userData.bar)};
 q.root.add(q.lean);q.lean.add(b.body);
 for(let i=0;i<36;i++)call.syncBike(q,1/60);
 assert(q.bar.rotation.y>.08&&Math.abs(q.bar.rotation.y-q.wheels[0].rotation.y)<1e-9&&
   Math.abs(q.fixedAxles[0].rotation.y-q.wheels[0].rotation.y)<1e-9&&q.wheels[1].rotation.y===0,
   name+' front steer and lower unsprung fork match, rear not steered');
 assert(q.fixedAxles.every((x,i)=>Math.abs(x.position.y-q.wheels[i].position.y)<1e-9&&Math.abs(x.rotation.x)<1e-12),name+' independent suspension with no rotating caliper');
 if(a.body.getObjectByName('BikeFrame:tail-socket')){
  const fork=b.body.getObjectByName('FrontFork:original-surfaces'),child=a.body.getObjectByName('FrontFork:original-surfaces');
   assert(fork&&child&&fork.parent===b.body&&child.parent===a.body&&q.fixedAxles[0].children.length===0,
     name+' original geometry only; empty front carrier is a transform, not an overlay');
   assert(!b.body.getObjectByName('FrontFork:anchored-crown')&&!b.body.getObjectByName('FrontFork:telescoping-stanchions'));
   assert(fork.children.length<=4&&fork.children.length&&fork.children.every(o=>o.userData.originalFork038&&!o.isInstancedMesh));
   const geom=(key,g,d)=>{
     const root=new raw.Group();root.add(g.scene);if(d.flip)g.scene.rotation.y=Math.PI;root.updateMatrixWorld(true);
     const bounds=new raw.Box3().setFromObject(root);root.scale.setScalar(2.9/(bounds.max.z-bounds.min.z));root.updateMatrixWorld(true);
     bounds.setFromObject(root);const center=bounds.getCenter(v());
     root.position.set(d.keepX?0:-center.x,-bounds.min.y+d.yoff,-center.z);root.updateMatrixWorld(true);
     const coords=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)].map(x=>Math.round(x*100000)).join('/');
     const keyTri=(a,i)=>[coords(a,i),coords(a,i+1),coords(a,i+2)].sort().join('|');
     const original=new Map(),closedTop=new Map();
     root.traverse(o=>{if(!o.isMesh||d.hide?.test(o.material.name))return;
       const f=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld),p=f.attributes.position;
       for(let i=0;i<p.count;i+=3){const t=keyTri(p,i);original.set(t,(original.get(t)||0)+1);}
       if(key==='chopper')for(const [start,n] of [[20746,38],[20784,24],[20808,96],[20938,42],[20980,96],[21076,26]])
         for(let i=start;i<start+n;i++)closedTop.set(keyTri(p,i*3),0);});
     const rendered=new Map();
     for(const o of [...gather(fork),...b.body.children.filter(o=>o.isMesh)]){
       const p=o.geometry.attributes.position;
       for(let i=0;i<p.count;i+=3){const k=keyTri(p,i);rendered.set(k,(rendered.get(k)||0)+1);}}
     let rawTris=0,full=0,mixed=0,anchored=0;
     for(const o of fork.children){const p=o.geometry.attributes.position,w=o.geometry.attributes.originalForkWeight;
       for(let i=0;i<p.count;i+=3){
         const k=keyTri(p,i);if(!d.steer)assert(original.has(k),name+' not one new triangle in the fork '+k);
         if(!d.steer)assert(rendered.get(k)<=original.get(k),name+' no duplicate visible native triangle '+k);rawTris++;
       }
       for(let i=0;i<w.count;i++){const v=w.getX(i);if(v>.93)full++;else if(v>0)mixed++;else anchored++;}
     }
     if(key==='chopper')assert([...closedTop.keys()].filter(k=>rendered.has(k)).length>=closedTop.size*.98,
       'long-rake dark original tubes, sleeves and links preserved even where they overlap the wheel mask');
     assert(rawTris===audit.nativeFork&&full>15&&mixed>50&&anchored>10,[name,rawTris,full,mixed,anchored].join('/'));
     return {rawTris,full,mixed,anchored};
   };
   function gather(g){const a=[];g.traverse(o=>{if(o.isMesh)a.push(o);});return a;}
   const native=geom(name,decode(data,raw),d);
   // Source geometry stays exactly in authored placement at the bind pose, including local material.
   assert(native.rawTris>75&&[...fork.children].every((o,i)=>o.material===child.children[i].material||o.material.vertexColors));
   const cant=seenAngle=>{
     b.body.updateMatrixWorld(true);
     const r=new raw.Raycaster(),samples=fork.children.flatMap(o=>{const p=o.geometry.attributes.position,w=o.geometry.attributes.originalForkWeight,a=[];
       for(let i=1;i<p.count;i+=9)if(w.getX(i)>.60)a.push(v().fromBufferAttribute(p,i).addScaledVector(v().fromBufferAttribute(p,i-1).sub(v().fromBufferAttribute(p,i)),.25));return a;});
     let hits=0;for(let i=0;i<samples.length;i+=Math.max(1,Math.floor(samples.length/45))){
       const p=samples[i],m=v().set(Math.cos(seenAngle),.027,Math.sin(seenAngle)).normalize();
       r.set(p.clone().addScaledVector(m,2),m.clone().negate());r.far=2.12;
       if(r.intersectObjects(fork.children,false).length)hits++;
     }
     return hits;
   };
   assert(cant(0)>12&&cant(.66)>12&&cant(Math.PI-.64)>12,name+' actual side and both three-quarter original surface ray samples');
   q.nativeFork038=call.bindNativeFork038(fork);
   const toKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*100000)).join('/'),bodyKeys=new Set();
   for(const o of b.body.children)if(o.isMesh){const P=o.geometry.attributes.position;
     for(let i=0;i<P.count;i++)bodyKeys.add(toKey(P.getX(i),P.getY(i),P.getZ(i)));}
   let changed=0,maxLocal=0,greatestRideDelta=0,maxSeam=0,maxStretch=0;
   function sampleWeld(){
     for(const {P,base} of q.nativeFork038.pieces)for(let i=0,k=0;i<P.count;i++,k+=3){
       if(bodyKeys.has(toKey(base[k],base[k+1],base[k+2])))maxSeam=Math.max(maxSeam,
         Math.hypot(P.getX(i)-base[k],P.getY(i)-base[k+1],P.getZ(i)-base[k+2]));
       if(i%3===2)for(const [a,b] of [[i,i-1],[i,i-2],[i-1,i-2]]){
         const u=a*3,w=b*3,l=Math.hypot(base[u]-base[w],base[u+1]-base[w+1],base[u+2]-base[w+2]);
         if(l>.018)maxStretch=Math.max(maxStretch,Math.hypot(P.getX(a)-P.getX(b),P.getY(a)-P.getY(b),P.getZ(a)-P.getZ(b))/l);
       }}
   }
   for(const [steer,x,z] of [[.93,0,-.32],[-.93,0,-.32],[.93,0,.41],[-.93,0,.41]]){
     Object.assign(q,{h:0,x,z,steer,speed:8});
     for(let i=0;i<24;i++){q.speed=8-i*.22;call.syncBike(q,1/60);}
     const f=q.fixedAxles[0],w0=q.wheels[0],s=Math.sin(f.rotation.y),c=Math.cos(f.rotation.y),rise=f.position.y-w0.userData.axleY;
     const snapshot=q.nativeFork038.pieces.map(({P})=>P.array.slice());
     greatestRideDelta=Math.max(greatestRideDelta,Math.abs(rise));
     assert(Math.abs(f.rotation.y-w0.rotation.y)<1e-10&&Math.abs(f.position.y-w0.position.y)<1e-10&&f.rotation.x===0);
     for(let j=0;j<q.nativeFork038.pieces.length;j++){
       const {P,base,weight}=q.nativeFork038.pieces[j],wz=w0.position.z;assert(P.array!==child.children[j].geometry.attributes.position.array);
       for(let i=0,k=0;i<weight.length;i++,k+=3){
         const t=weight[i],bx=base[k],by=base[k+1],bz=base[k+2],dz=bz-wz,dx=bx*(c-1)+dz*s,dy=rise,dz2=dz*(c-1)-bx*s,
           p=v().fromBufferAttribute(P,i),e=p.distanceTo(v().set(bx+t*dx,by+t*dy,bz+t*dz2));
         maxLocal=Math.max(maxLocal,e);if(t>.93&&Math.abs(p.y-by)>.013)changed++;
         if(t===0)assert(p.distanceTo(v().set(bx,by,bz))<1e-7,'neck/crown vertices never detach');
       }}
     const phase=w0.rotation.x;w0.rotation.x+=1.73;
     // Rotor phase cannot alter any original fork vertex or carrier.
     call.updateNativeFork038(q);snapshot.forEach((vertices,j)=>assert.deepEqual(q.nativeFork038.pieces[j].P.array,vertices));
     w0.rotation.x=phase;
   }
   assert(maxLocal<.002&&greatestRideDelta>.014&&changed>12,name+' stock material carries real steering/suspension/body motion '+[maxLocal,greatestRideDelta,changed]);
   // A moving player braking over the established curb gives sharper rebound
   // than a static pose. Keep welded seams exact and bound stretching under it.
   for(const sign of [-1,1])for(let i=0;i<36;i++){
     Object.assign(q,{z:-1.3+i*.055,steer:.90*sign,speed:Math.max(.1,8-i*.25)});
     call.syncBike(q,1/60);sampleWeld();
   }
   assert(maxSeam<.000002&&maxStretch<2.2,name+' adjacent original vertices do not split or overstretch '+[maxSeam,maxStretch]);
   console.log('ok: exact authored fork, side and both three-quarter rays',name,JSON.stringify({...native,ride:greatestRideDelta,error:maxLocal,maxSeam,maxStretch}));
   const tail=b.body.getObjectByName('BikeFrame:tail-socket'),f=b.body.getObjectByName('RearFender:fixed');
   assert(!f,'у всех моделей своё заднее крыло, второе не добавляется');
   assert(tail.parent===b.body&&b.wheels.every(w=>!w.getObjectByName(tail.name)),'tail socket absolutely not on wheel/suspension');
   assert(tail.userData.fitted&&tail.userData.lens[2]<-.07&&tail.children[0].children[0]?.geometry);
   q.root.updateMatrixWorld(true);const tailMatrix=tail.matrixWorld.elements.slice();
   b.wheels[0].rotation.x+=1.22;b.wheels[1].rotation.x+=2.9;
   q.root.updateMatrixWorld(true);
   assert(gap(tailMatrix,tail.matrixWorld.elements)<1e-12,'rotor angle cannot move stoplight or fender');
   q.h=-.67;q.root.rotation.y=q.h;q.lean.rotation.z=1.37;q.lean.rotation.x=-.29;
   q.root.updateMatrixWorld(true);
   assert(gap(tailMatrix,tail.matrixWorld.elements)>.3,'tail follows crash lean and frame yaw');
   assert(q.lean.worldToLocal(tail.getWorldPosition(v())).distanceTo(tail.position)<1e-9);
   q.speed=q.steer=0;q.z=-10;q.h=0;q.lean.rotation.set(0,0,0);q.lean.position.set(0,0,0);call.syncBike(q,0);
   for(const w of q.wheels)assert(Math.abs(w.getWorldPosition(v()).y-w.userData.r)<.0013,name+' neutral tyre contact without inset or float');
 }
 report.push([name,audit.rotating,axles]);
}
console.log('ok: six original chassis, all wheel provenance, world axle, old fork never in rotor, 36 phases',JSON.stringify(report));
