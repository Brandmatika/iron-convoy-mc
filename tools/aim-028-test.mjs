import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';
assert(process.argv[2],'Give a pinned local Three r186 module');
const bytes=fs.readFileSync(resolve(process.argv[2]));
const THREE=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const text=fs.readFileSync(new URL('../m/people.js',import.meta.url),'utf8');
const d=Buffer.from(text.split('body:"')[1].split('"')[0],'base64'),g=JSON.parse(d.subarray(20,20+d.readUInt32LE(12)).toString());
const source=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b,page.indexOf(a)+1));
const ctx=`
const V=(x,y,z)=>new THREE.Vector3(x,y,z),V3=()=>V(0,0,0),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const _qa=new THREE.Quaternion(),_qb=_qa.clone(),_qc=_qa.clone(),WR={walkFacing:0};
const scene=new THREE.Scene(),PISTOL_G=new THREE.Group(),gunMesh9=b=>{if(!b.pistol){b.pistol=PISTOL_G.clone();scene.add(b.pistol);}return b.pistol;};
`;
const tests=`
const B={},bones=g.nodes.slice(0,65).map(o=>{
  const a=new THREE.Bone();a.name=o.name;B[a.name]=a;
  if(o.translation)a.position.fromArray(o.translation);if(o.rotation)a.quaternion.fromArray(o.rotation);if(o.scale)a.scale.fromArray(o.scale);
  return a;});
for(let i=0;i<bones.length;i++)for(const j of g.nodes[i].children||[])if(bones[j])bones[i].add(bones[j]);
const root=new THREE.Group();root.scale.setScalar(1.15);scene.add(root);root.add(B.root);
const b={h:0,ch:{root,B}},save=bones.map(q=>q.quaternion.clone());
const a=B.upperarm_r,e=B.lowerarm_r,h=B.hand_r;let minimum=180;
for(const [p,z,y] of [[0,36,1.58],[13,25,1.62],[-15,24,1.6]]){
  bones.forEach((q,i)=>q.quaternion.copy(save[i]));root.updateMatrixWorld(true);
  const m=footShotOrigin(b,p,z,1,y),target=V(p,y,z),from=h.getWorldPosition(V3());
  const E=e.getWorldPosition(V3()),ua=a.getWorldPosition(V3()).sub(E),la=from.clone().sub(E);
  const angle=ua.angleTo(la)*180/Math.PI;minimum=Math.min(minimum,angle);
  assert(angle>163&&angle<177,'real arm straightens without elbow inversion: '+angle);
  const local=V(0,0,1).applyQuaternion(b.pistol.quaternion);
  assert(local.dot(target.sub(m).normalize())>.999999,'game tracer follows the same orientation as the held prop');
}
console.log('ok: original character bones, minimum elbow angle '+minimum.toFixed(1)+'°, avatar prop to marker aligned');
`;
vm.runInNewContext(ctx+source('function aimBone(', '/* pose rider on bike:')+source('function wrReach(B','function startDismount(')
  +source('function footShotOrigin(', 'function gameAimTrace(')+tests,{THREE,g,assert,Math,console});
