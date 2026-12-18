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
const document={createElement:()=>({getContext:()=>null})};`;
const source=helper+ext('function rod(', 'function glowSprite(')+ext('function gClone(', '/* bake textures')+ext('const VCM=', 'const STY=').slice(0,ext('const VCM=', 'const STY=').indexOf('function riderOpts('))+ext('const MODEL_DEFS=', 'function makeBody(')+ext('function modelBody(', 'function setBody(');
const physics=`const MOUNTAIN=false,T=0,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),solidRoll=(_b,w)=>w,
wrEase=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),fallenY=()=>0;
const terrainHeight=()=>0,curbSupport=(x,z,r)=>z>.2?.13:0;`+ext('function axlePose(', '// Опоры опрокинутого')+ext('function syncBike(', 'function stepPlayerDrive(');
const call=new Function('THREE',source+physics+`return {syncBike,model:(key,g)=>{const d=MODEL_DEFS[key];MODELS[key]={tpl:buildTpl(g,d)};return [modelBody(key,0x47494a),modelBody(key,0x503227),d];}};`)(raw);
const report=[];
const v=()=>new raw.Vector3();
function poseTuple(g){g.updateWorldMatrix(true,false);return g.matrixWorld.elements.slice();}
function gap(a,b){return Math.max(...a.map((x,i)=>Math.abs(x-b[i])));}
for(const [name,data] of Object.entries(packed)){
 const [a,b,d]=call.model(name,decode(data,raw));
 const audit=a.body.userData.partAudit;assert(audit&&audit.source>3000&&audit.kept>1000&&audit.rotatingImported===0);
 assert.equal(audit.source,audit.kept+audit.trimmed+audit.suppressed[0]+audit.suppressed[1],name+' raw triangle conservation: stationary, deliberate trim or quarantined');
 if(name==='seventy2')assert(audit.protected.some(q=>q[1]==='headlight'&&q[2]>100),'original lens/atlas not put under rotating axle');
 const fixed=a.body.children.filter(o=>o.userData.fixedAxle).sort((x,y)=>x.userData.fixedAxle-y.userData.fixedAxle);
 assert.equal(a.wheels.length,2);assert.equal(fixed.length,2);assert(fixed[0].children.length<=2&&fixed[1].children.length<=1,'batched hardware per axle');
 assert(a.wheels[0]!==b.wheels[0]&&a.wheels[1]!==b.wheels[1],'each actor owns its suspension and steering transforms');
 const axles=[];
 for(let i=0;i<2;i++){
   const w=a.wheels[i],f=fixed[i],R=w.userData.r;
   assert(w.userData.certifiedRotor&&f.parent===w.parent&&!f.parent?.userData.wheel);
   assert(w.children.length===2&&w.children.every(o=>o.isMesh&&o.userData.domain==='certified-rotor'&&o.material.name.startsWith('rotor034:')));
   const points=[];
   for(const m of w.children)if(m.material.name==='rotor034:tyre'){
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
   assert(prMax-prMin<.0047&&prMin>R*.975,'tire stays circular under rotation '+[name,i,prMin,prMax,R]);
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
   q.frontFork=b.body.getObjectByName('FrontFork:telescoping-stanchions');
   const crown=b.body.getObjectByName('FrontFork:anchored-crown'),mk=new raw.Matrix4(),anc=q.frontFork.userData.top,low=q.fixedAxles[0].userData.forkLower;
   assert(q.frontFork.parent===b.body&&crown.parent===b.body&&crown.children.length>0&&!q.wheels[0].getObjectByName(q.frontFork.name));
   // Real transform at both steering extremes and a forced height difference on the stock curb fixture.
   for(const [steer,x,z] of [[.93,0,-.32],[-.93,0,-.32],[.93,0,.41],[-.93,0,.41]]){
     Object.assign(q,{h:0,x,z,steer,speed:8});
     for(let i=0;i<24;i++)call.syncBike(q,1/60);
     const f=q.fixedAxles[0],S=Math.sin(f.rotation.y),C=Math.cos(f.rotation.y);
     for(let i=0;i<2;i++){
       const s=i?1:-1;q.frontFork.getMatrixAt(i,mk);
       const lower=v().set(f.position.x+s*low[0]*C+low[2]*S,f.position.y+low[1],f.position.z-s*low[0]*S+low[2]*C);
       const top=v().set(s*anc[0],anc[1],anc[2]);
       assert(v().set(0,-.5,0).applyMatrix4(mk).distanceTo(lower)<.036&&v().set(0,.5,0).applyMatrix4(mk).distanceTo(top)<.036,
         name+' load and steer ends overlap both sockets physically');
     }}
   const tail=b.body.getObjectByName('BikeFrame:tail-socket'),f=b.body.getObjectByName('RearFender:fixed');
   if(['fatboy','iron883','chopper'].includes(name))assert(f&&f.parent===b.body&&tail.position.distanceTo(v().fromArray(f.userData.mountTip))<1e-10);
   else assert(!f,'do not add a second fender to good stock variants');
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
 report.push([name,audit.suppressed,audit.protected.length,axles]);
}
console.log('ok: six original chassis, all wheel provenance, world axle, old fork never in rotor, 36 phases',JSON.stringify(report));
