import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ext=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const THREE=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const env=`const V=(x,y,z)=>new THREE.Vector3(x,y,z),V3=()=>V(0,0,0),UP=V(0,1,0),CAB={m:null};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mat=(color,roughness,metalness)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const cv=(width,height)=>[{width,height},{}],ctex=image=>new THREE.CanvasTexture(image);
function ltex(name,cb){cb(new THREE.Texture());}
`;
const test=`const cases=[];
for(const [h,w,l] of [[1.72,1.05,2.5],[1.51,.98,2.5],[2.16,1.15,2.5]])for(const aspect of [1.6,16/9]){
 const car={H:h,W:w,L:l,root:new THREE.Group()},d=buildCockpit(car),cam=new THREE.PerspectiveCamera(d.fov,aspect,.10,90);
 d.g.visible=true;car.root.updateMatrixWorld(true);cam.position.copy(d.eye);
 cam.lookAt(d.eye.clone().add(V(0,-d.lookDrop,1)));cam.updateMatrixWorld(true);
 const rc=new THREE.Raycaster(),counts={},rows=[];
 const opaque=q=>!q.object.material.transparent||q.object.material.opacity>.22;
 for(let j=0;j<21;j++){
   const row={};rows.push(row);
   for(let i=0;i<35;i++){
     rc.setFromCamera(new THREE.Vector2(-1+(i+.5)*2/35,1-(j+.5)*2/21),cam);
     const ray=rc.intersectObject(d.g,true).find(opaque),name=ray?.object.material.name||'street';
     counts[name]=(counts[name]||0)+1;row[name]=(row[name]||0)+1;
   }
 }
 const dash=rows.at(-1),stroke=(counts.Cab_WindscreenFrame||0)+(counts.Cab_A_Pillar||0),clutter=(counts.street||0);
 assert(Object.entries(dash).filter(([k])=>k==='Cab_DashSolid'||k==='Cab_LeatherCap'||k==='Cab_DoorTrim'||k==='Cab_Column').reduce((n,v)=>n+v[1],0)>=22,'continuous bottom frame '+JSON.stringify(dash));
 assert((counts.Cab_RoofLining||0)>15&&stroke>17,'real roof and connected frame are seen '+JSON.stringify(counts));
 assert(clutter>190&&clutter<520,'street occupies visible center while body stays visible '+JSON.stringify(counts));
 // Project directly to a point on each A pillar; unlike a generic frame ray this rejects roof/header masquerading as a side pillar.
 for(let side=0;side<2;side++){
   const a=V(...d.envelope.frontA[side]),b=V(...d.envelope.frontB[side]);
   let seen=false;
   for(const f of [.32,.44,.55,.65,.74]){
     const p=a.clone().lerp(b,f),ndc=p.clone().project(cam);
     if(Math.abs(ndc.x)>=.97||Math.abs(ndc.y)>=.97)continue;
     rc.set(d.eye,p.sub(d.eye).normalize());
     if(rc.intersectObject(d.g,true).find(opaque)?.object.material.name==='Cab_A_Pillar')seen=true;
   }
   assert(seen,'expect separately visible '+(side?'passenger':'driver')+' A pillar '+JSON.stringify(counts));
 }
 // View retains a central ray to the road and the digits printed on the gauge.
 rc.setFromCamera(new THREE.Vector2(0,0),cam);
 assert(!rc.intersectObject(d.g,true).find(opaque),'central windshield not occluded');
 const lcdPoint=d.meter.localToWorld(V(0,-.015,0));rc.set(d.eye,lcdPoint.sub(d.eye).normalize());
 assert(rc.intersectObject(d.g,true).find(opaque)?.object===d.meter,'numeric speed field in sight');
 let total=0,shown=0;
 for(let y=1;y<=7;y++)for(let x=1;x<=13;x++){
   const q=d.meter.localToWorld(V((x/14-.5)*.414,(y/8-.5)*.153,0));rc.set(d.eye,q.clone().sub(d.eye).normalize());total++;
   if(rc.intersectObject(d.g,true).find(opaque)?.object===d.meter)shown++;
 }
 assert(shown/total>.55,'meter remains readable '+shown+'/'+total);
 assert(d.mirrors.length===1&&d.envelope.end[2]>d.envelope.body[0]&&d.envelope.end[2]<d.envelope.body[1],'one mirror and end of column physically inside dashboard');
 cases.push([h,aspect,clutter,counts.Cab_RoofLining,stroke,shown,total]);
}
console.log('ok: cab neutral coverage, both uprights, roof, readable gauge and joined shaft',JSON.stringify(cases));
`;
new Function('THREE','assert',env+ext('function rod(', 'function glowSprite(')+ext('function gClone(', '/* bake textures')+ext('function cabinMaterials(', 'function syncCockpit(')+test)(THREE,assert);
