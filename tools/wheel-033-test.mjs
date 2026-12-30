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
const call=new Function('THREE',...Object.keys(BK),source+physics+`return {syncBike,model:(key,g)=>{const d=MODEL_DEFS[key];MODELS[key]={tpl:buildTpl(g,d)};return [modelBody(key,0x47494a),modelBody(key,0x503227),d];}};`)(raw,...Object.values(BK));
const report=[];
for(const [name,data] of Object.entries(packed)){
 const [a,b,d]=call.model(name,decode(data,raw));assert.equal(a.wheels.length,2);assert.equal(b.wheels.length,2);
 assert(a.wheels[0]!==b.wheels[0]&&a.wheels[1]!==b.wheels[1],'clones own independent spin and suspension transforms');
 a.body.updateMatrixWorld(true);b.body.updateMatrixWorld(true);
 const info=[];
 for(let j=0;j<2;j++){
   const w=a.wheels[j],R=w.userData.r||0,B=new raw.Box3(),part=w.children.filter(o=>o.isMesh),n=part.reduce((s,m)=>s+m.geometry.attributes.position.count/3,0),ang=new Uint32Array(24);
   for(const mesh of part){const p=mesh.geometry.attributes.position;B.expandByObject(mesh);for(let i=0;i<p.count;i++){
     const y=p.getY(i),z=p.getZ(i);if(Math.hypot(y,z)>R*.77)ang[(Math.floor((Math.atan2(y,z)+Math.PI)*12/Math.PI)+24)%24]++;}}
   const sectors=Array.from(ang).filter(x=>x>2).length;
   const anchor=w.getWorldPosition(new raw.Vector3()),sample=part[0];let streetStatic=0,spinningLower=0;
   for(const o of a.body.children){if(!o.isMesh)continue;const p=o.geometry.attributes.position;
     for(let k=0;k<p.count;k++){const y=p.getY(k)-anchor.y,z=p.getZ(k)-anchor.z,r0=Math.hypot(y,z);
       if(y<-.11&&Math.abs(p.getX(k))<d.ww*1.08&&r0>R*.78&&r0<R*1.095)streetStatic++;}}
   for(const o of part){const p=o.geometry.attributes.position;
     for(let k=0;k<p.count;k++)if(p.getY(k)<-.11&&Math.hypot(p.getY(k),p.getZ(k))>R*.78)spinningLower++;}
   let movement=0;if(sample){
     const po=sample.geometry.attributes.position;let t=0;
     for(let k=1;k<po.count;k++)if(Math.hypot(po.getY(k),po.getZ(k))>Math.hypot(po.getY(t),po.getZ(t)))t=k;
     const p0=new raw.Vector3().fromBufferAttribute(po,t),v=sample.localToWorld(p0.clone());
     w.rotation.x=1.35;w.updateMatrixWorld(true);movement=sample.localToWorld(p0.clone()).distanceTo(v);assert(w.getWorldPosition(new raw.Vector3()).distanceTo(anchor)<1e-7,'hub fixed under rotation');
   }
   if(!process.argv.includes('--report')){
     assert(n>260&&sectors>=(d.weld?12:21)&&R>=.28&&R<.58&&movement>.3,JSON.stringify({name,j,n,sectors,R,movement,hub:anchor.toArray()}));
     assert.equal(Math.abs(b.wheels[j].rotation.x),0,'rotation not shared with another bike');
   }
   info.push({n,R:+R.toFixed(3),sectors,movement:+movement.toFixed(3),hub:anchor.toArray().map(x=>+x.toFixed(3)),streetStatic,spinningLower});
 }
 if(!process.argv.includes('--report')){
   const root=new raw.Group(),lean=new raw.Group();
   root.add(lean);lean.add(b.body);
   const q={x:0,z:0,speed:7.5,h:.18,vh:.18,steer:.27,root,lean,wheels:b.wheels,wheelR:b.wheels.map(w=>w.userData.r),seed:1,
      support:[.13,0],bar:b.body.children.find(o=>o.userData.bar)};
   call.syncBike(q,1/30);
   const angles=q.wheels.map(w=>w.rotation.x);
   const y0=q.wheels[0].getWorldPosition(new raw.Vector3()).y-q.wheelR[0];
   const y1=q.wheels[1].getWorldPosition(new raw.Vector3()).y-q.wheelR[1];
   assert(angles.every(x=>x>.40&&x<.95)&&y0-y1>.06,'forward spin and independent suspension '+[name,y0,y1]);
   if(d.cal)assert(Math.abs(y0-.13)<.02&&Math.abs(y1)<.02,'calibrated tire contacts follow the supported road '+[name,y0,y1]);
   const frameRoll=lean.rotation.z,vehicleHeading=root.rotation.y,base=q.wheels.map(w=>w.userData.axleY);
   q.speed=-7.5;call.syncBike(q,1/30);
   assert(q.wheels.every((w,i)=>Math.abs(w.rotation.x)<1e-7&&w.userData.axleY===base[i]),'signed reverse spin and fixed authored axles '+name);
   assert(root.rotation.y===vehicleHeading&&Math.abs(lean.rotation.z-frameRoll)<.10,'bike does not tilt with wheel spin '+name);
 }
 report.push([name,info]);
}
console.log('stock GLB wheel rotation + angular support',JSON.stringify(report));

