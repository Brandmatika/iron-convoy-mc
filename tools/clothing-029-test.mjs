import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('index.html'),i=html.indexOf('function civilianRegion('),j=html.indexOf('function makeCivilian(',i);
const ctx=vm.createContext({Math});vm.runInContext(html.slice(i,j),ctx);
const region=ctx.civilianRegion,volume=ctx.civilianVolume;
assert(/const m=new THREE\.MeshStandardMaterial\(\{color:0xffffff,vertexColors:true,roughness:\.91,metalness:0,transparent:false,depthWrite:true\}\)/.test(html),'clothing uses an opaque material without the printed body texture');
let samples=[];
for(const [file,asset] of [['m/people.js','body'],['m/female.js','Female']]){
 const m=read(file).match(new RegExp(asset+'[\x22\x27]?'+'\\s*:\\s*["\\x27]([A-Za-z0-9+/=]+)'));assert(m,file);
 const b=Buffer.from(m[1],'base64'),len=b.readUInt32LE(12),glb=JSON.parse(b.subarray(20,20+len)),bin=28+len,
   view=new DataView(b.buffer,b.byteOffset,b.byteLength);
 const types={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},size={5121:1,5123:2,5125:4,5126:4};
 const get={5121:(o)=>view.getUint8(o),5123:o=>view.getUint16(o,true),5125:o=>view.getUint32(o,true),5126:o=>view.getFloat32(o,true)};
 const vec=(id,k)=>{
   const a=glb.accessors[id],v=glb.bufferViews[a.bufferView],n=types[a.type],w=size[a.componentType];
   const base=bin+(v.byteOffset||0)+(a.byteOffset||0)+k*(v.byteStride||w*n);
   return Array.from({length:n},(_,i)=>get[a.componentType](base+i*w));};
 let cloth=0,leg=0,deformed=0,skin=0;
 for(const node of glb.nodes){
  if(node.mesh===undefined||node.skin===undefined)continue;
  const sk=glb.skins[node.skin];
  for(const m of glb.meshes[node.mesh].primitives){
   const a=m.attributes; if(a.JOINTS_0===undefined||!/^MI_Superhero/.test(glb.materials[m.material]?.name||''))continue;
   for(let k=0;k<glb.accessors[a.POSITION].count;k++){
    const [x,y,z]=vec(a.POSITION,k),js=vec(a.JOINTS_0,k),ws=vec(a.WEIGHTS_0,k);
    const id=ws.indexOf(Math.max(...ws)),name=glb.nodes[sk.joints[js[id]]].name.toLowerCase(),r=region(name,y);
    if(/thigh|calf|foot|ball/.test(name)){assert(r==='pants'||r==='shoe',name);leg++;}
    if(/upperarm|lowerarm|spine/.test(name))assert(r==='top',name);
    if(/hand|index|pinky|middle|ring|thumb|neck|head/.test(name))assert.equal(r,'skin',name);
    if(r==='skin'){skin++;continue;}
    cloth++;const p=volume(name,x,y,z,file.includes('female')?1:0);
    assert(p.every(Number.isFinite));
    if(Math.hypot(p[0]-x,p[1]-y,p[2]-z)>.002)deformed++;
   }
  }
 }
 assert(cloth>3500&&leg>1500&&skin>500&&deformed>2500,{file,cloth,leg,skin,deformed});
 samples.push({asset,cloth,leg,deformed,skin});
}
console.log('ok: original male & female GLB joints, opaque full-length clothing volume',JSON.stringify(samples));
