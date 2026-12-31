import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';

assert(process.argv[2],'Give a local copy of the official Three.js r186 module; no network calls are made.');
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const moduleText=src.split('<script type="module">')[1].split('</script>')[0]
  .split('\n').filter(l=>!l.startsWith('import ')).join('\n');
const official=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const BIKEMOD=await import('../gfx/bikes.js');const STAGE={...await import('../gfx/stage.js'),...await import('../gfx/traffic8.js'),...await import('../gfx/people8.js')};// ступени графики 0–6; детали города (gfx/city1.js) заменены пустой группой
const nop=()=>{},faults=process.argv.includes('--render-faults'),convoyTest=process.argv.includes('--convoy'),raceTrafficTest=process.argv.includes('--race-traffic'),cityPassTest=process.argv.includes('--city-pass'),rosterTest=process.argv.includes('--roster');
function run(hash,scenario='') {
 const elements=new Map(), raf=[], K=new Map();
 const stored=scenario==='roster-saved'?{members:[{i:9,style:'chopper'},{i:1,style:'bobber'},{i:1,style:'bagger'},{i:2,style:'chopper'}],bike:{model:'electra',tank:0x542841},dist:{home:60},missionNo:2,cash:81}:null;
 let now=0,renders=0,seed=691,postFail=false,mirrorFail=false,lost=false,post=0,direct=0,reset=0;
 const math=Object.create(Math);math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
 function el(){
   const attrs=new Set(),listeners=new Map(),link={};
   const gfx=new Proxy({getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4),width:w,height:h}},createImageData(w,h){return this.getImageData(0,0,w,h)},
     createLinearGradient:()=>({addColorStop:nop}),createRadialGradient:()=>({addColorStop:nop}),measureText:txt=>({width:String(txt).length*9})},
     {get(o,k){return k in o?o[k]:nop;}});
   return {style:{},width:360,height:360,textContent:'',classList:{add(...a){for(const k of a)attrs.add(k);},remove(...a){for(const k of a)attrs.delete(k);},toggle(k,on){if(on??!attrs.has(k))attrs.add(k);else attrs.delete(k);},contains:k=>attrs.has(k)},
     append:nop,appendChild:nop,replaceChildren:nop,remove:nop,setAttribute(k,v){link[k]=v;},getContext:()=>gfx,parentNode:{classList:{toggle:nop}},
     addEventListener(type,fn){listeners.set(type,fn)},dispatch(type,e){listeners.get(type)?.(e);},click(){listeners.get('click')?.({preventDefault:nop,stopImmediatePropagation:nop});}};
 }
 const document={readyState:'loading',hidden:false,head:el(),body:el(),createElement:el,createTextNode:nop,addEventListener:nop,
   getElementById(k){if(!elements.has(k))elements.set(k,el());return elements.get(k);},querySelector(k){return this.getElementById(k);}};
 class Renderer {
   constructor({canvas}){this.domElement=canvas;this.shadowMap={};this.info={reset:nop,render:{calls:11,triangles:200},memory:{textures:0,geometries:0}};}
   setPixelRatio(){} setSize(){} setRenderTarget(target){this.target=target;} getRenderTarget(){return this.target??null;}
   getContext(){return {isContextLost:()=>lost};} resetState(){reset++;this.target=null;}
   render(){if(this.target&&mirrorFail){mirrorFail=false;throw Error('fixture: reflection failure');}renders++;if(!this.target)direct++;}
   clear(){}
 }
 class Composer {
   constructor(renderer){this.renderer=renderer;this.passes=[];}
   addPass(pass){this.passes.push(pass);} setPixelRatio(){} setSize(){} reset(){reset++;}
   render(){if(postFail){postFail=false;throw Error('fixture: optional postprocess failed');}
     post++;this.renderer.render(this.passes[0].scene,this.passes[0].camera);}
 }
 class Pass {constructor(scene,camera){this.scene=scene;this.camera=camera;} setSize(){}}
 class TextureLoader {load(){return new official.Texture();}}
 class PMREMGenerator {fromScene(){return {texture:new official.Texture()};} fromEquirectangular(){return this.fromScene();} dispose(){}}
 const T={...official,ShaderChunk:new Proxy({...official.ShaderChunk},{get:(o,k)=>o[k]??''}),ColorManagement:{enabled:false},WebGLRenderer:Renderer,TextureLoader,PMREMGenerator};
 const window={},location={hash,protocol:'http:',reload:nop};
 const ctx={...STAGE,buildCity1:()=>({group:new T.Group(),stats:{},setOn:nop}),buildMaterials2:()=>({setOn:nop,vehicle:nop,bodies:new Set()}),makeFoot8:()=>null,riverGrid:()=>new THREE.BufferGeometry(),buildRiver13:()=>null,buildBeacon:()=>null,mp4:()=>null,buildBreak12:()=>null,makeCareer:()=>new Proxy({on:false,S:{},offers:[]},{get:(o,k)=>k in o?o[k]:()=>null}),CKEY:'x',BRO:{},nameFor:(c,t)=>t,buildWear8:()=>null,buildFace8:()=>null,face8:()=>({}),FACES:[{}],GUNS:[{id:'fists'},{id:'bat'},{id:'pistol'},{id:'sawed'}].map(g=>({...g,name:g.id})),makeUi9:()=>new Proxy({},{get:(o,k)=>k==='belt'||k==='talk'?false:()=>{}}),buildArms9:()=>null,pellets:()=>0,buildFx8:()=>{throw Error('искры проверяются в браузере')},masterOut:nop,buildTyres8:nop,buildNight4:()=>({setOn:nop,tick:nop}),buildNature6:()=>{throw Error('без природы: проверяется запасной путь')},vnoise:()=>.5,buildWater6:nop,buildTrees8:()=>{throw Error('без новых деревьев: запасной путь')},buildGorge8:()=>{throw Error('без тумана')},buildRide7:()=>({mark:nop,tick:nop,mesh:new T.Group()}),buildStorm5:()=>({setOn:nop,tick:nop,group:new T.Group()}),buildReflect3:()=>({setOn:nop,frame:nop,reset:nop,base:0}),...BIKEMOD,T,GLTFLoader:null,SkeletonUtils:null,EffectComposer:faults?Composer:null,RenderPass:faults?Pass:null,ShaderPass:faults?Pass:null,UnrealBloomPass:faults?Pass:null,window,location,document,
   innerWidth:1280,innerHeight:800,devicePixelRatio:1,navigator:{maxTouchPoints:0},performance:{now:()=>now},Math:math,
   setTimeout:nop,clearTimeout:nop,setInterval:nop,requestAnimationFrame(fn){raf.push(fn);},localStorage:{getItem:()=>stored?JSON.stringify(stored):null,removeItem:nop,setItem:nop},
   addEventListener(type,fn){K.set(type,fn);},console:{warn:nop,log:nop}};
 vm.runInNewContext(scenario?moduleText.replace('window.__G={','window.__fixture={rects,addRect,makeUnit,makeBike,resetTrail,trackAt,trackNear,raceBodyDepth,raceTrafficSegment,districtOf,navVia,blocked,raceDepth,cityPassProbe,CITY_EDGE037,onWorld,onWalk,curbSupport};window.__G={'):moduleText,ctx,{filename:'index.html:module'});
 assert(window.__G?.player&&renders>0,hash||'city first frame');
 document.getElementById(scenario==='roster-saved'?'bCont':hash==='#mountain'?'bMountain':hash==='#race'?'bRace':'bNew').click();
 document.getElementById('dbg').style.display='block';

 if(scenario==='edges-037'){
   const G=window.__G,X=window.__fixture,p=G.player,E=X.CITY_EDGE037;
   if(hash==='#race'||hash==='#mountain'){
     assert(!E.root&&!G.scene.getObjectByName('CityEdge:physical limit'),'city borders only; separate modes are unchanged');
     console.log('ok: no city edge objects in '+hash);return;
   }
   const root=E.root,V=official.Vector3,ray=new official.Raycaster(),start=new V(),dir=new V(),L=217;
   assert(root&&root.children.length===2&&root.children.every(m=>m.isInstancedMesh&&!m.castShadow));
   const tris=root.children.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0);
   assert(tris<12500,'two unshadowed submissions, bounded geometry: '+tris);
   assert.equal(E.ends.length,30,'8 grid streets per edge, except the two west exits');
   const aim=(x,y,z,dx,dz,length,objs=root.children)=>{
     ray.set(start.set(x,y,z),dir.set(dx,0,dz).normalize());ray.far=length;return ray.intersectObjects(objs,true)[0];
   };
   G.scene.updateMatrixWorld(true);
   const pos=(a,u,v)=>a==='x'?[u,v]:[v,u];
   for(const s of E.ends){
     const {axis:a,s:k,b,r}=s,[x,z]=pos(a,b-k*4,r);
     assert(X.onWorld(x,z)&&!X.blocked(x,z,0),'travelling lane still valid inside '+s.side+r);
     const hit=aim(x,.65,z,a==='x'?k:0,a==='z'?k:0,5.5);
     assert(hit&&hit.distance>3.99&&hit.distance<4.5,'at each true stop a low visible guardrail begins at the boundary '+s.side+r);
     assert(!X.onWorld(...pos(a,b+k*.035,r))&&X.blocked(...pos(a,b+k*.035,r),0),'guardrail visibility cannot advertise a traversable road');
   }
   for(const s of E.spans)for(let t=s.a+.42;t<s.c-.42;t+=.73){
     const {axis:a,b,s:k}=s,[x,z]=pos(a,b-k*.31,t),[ox,oz]=pos(a,b+k*.04,t),h=G.groundY(...pos(a,b,t));
     assert(!X.onWorld(ox,oz),'spans never cross a valid outside shoulder '+[a,b,k,t]);
     const hit=aim(x,h+.16,z,a==='x'?k:0,a==='z'?k:0,1.1);
     assert(hit&&hit.distance>=.296&&hit.distance<.63,'curb reads at its original true edge '+[a,b,k,t,hit?.distance]);
   }
   for(const sx of [-1,1])for(const sz of [-1,1]){
     const hit=aim(sx*(L-.6),.16,sz*(L-.6),sx,sz,1.8);
     assert(hit&&hit.distance>.82&&hit.distance<.92,'diagonal corners have no disconnected edge');
   }
   // Captured approach was near the east edge, northbound, not on the western pass.
   for(const dz of [-.2,-.65,-1.8]){
     const q=aim(216.62,.15,144,1,dz,2.6);
     assert(q&&Math.abs(q.point.x-217.012)<.006,'edge is seen obliquely from the screenshot position');
   }
   for(const z of [-150,-30])for(const offset of [-5.8,-3.2,0,3.2,5.8]){
     assert(X.onWorld(-219,z+offset)&&!X.blocked(-219,z+offset,.2)&&!aim(-212,.24,z+offset,-1,0,8.2),'no residual west slab at legal mouth '+[z,offset]);
   }
   for(const x of [-90,30,150])for(const z of [38.12,60,81.88]){
     assert(!X.blocked(x,z,.54)&&!aim(x,.6,z,0,1,5),'river bridge lanes remain open');
   }
   assert(X.onWalk(21.9,-60)&&G.groundY(21.9,-60)===.3&&X.curbSupport(22.18,-60,.42)>.24&&G.groundY(22.25,-60)===0,'ordinary quarter-sidewalk curb slope stays unchanged');
   const lane=G.scene.getObjectByName('City:lane-dashes'),mat=new official.Matrix4(),v=new V();
   assert(lane&&lane.isInstancedMesh);
   for(let i=0;i<lane.count;i++){
     lane.getMatrixAt(i,mat);v.setFromMatrixPosition(mat);
     const horizontal=Math.abs(mat.elements[8])>.5,t=horizontal?v.x:v.z,r=horizontal?v.z:v.x;
     if(Math.abs(t)>L-8)assert(horizontal&&t<0&&(r===-150||r===-30),'no paint leads past a genuine stop');
   }
   G.traffic.length=0;
   for(const u of G.enemies){u.g.alert=true;u.state='guard';u.fireCd=999;Object.assign(u.b,{x:192,z:168,speed:0});}
   G.setRain(true);
   const place=(x,z,h,speed)=>{Object.assign(p,{x,z,h,vh:h,speed,steer:0});G.syncBike(p,0);X.resetTrail(G.club);};
   const tick=n=>{for(let i=0;i<n;i++){now+=50;raf.shift()();}};
   K.get('keydown')({code:'KeyW',preventDefault:nop,repeat:false});
   place(215.3,144,Math.PI,3);tick(36);
   assert(p.z<132&&p.x>215.1&&p.x<215.5&&!p.fallen,'parallel outer lane still drivable in rain '+[p.x,p.z]);
   place(214.8,150,Math.PI/2,3);tick(10);
   assert(p.x>215.0&&p.x<=217&&!p.fallen,'cross street reaches existing physical map edge then stops');
   assert(G.renderStatus().errors===0,'normal frame remains valid');
   console.log('ok: 4 complete edges, 4 diagonal corners, 30 real dead ends, E screenshot, 2 open west roads and 3 bridges',JSON.stringify({spans:E.spans.length,triangles:tris,drawBatches:root.children.length}));return;
 }
 if(scenario==='targets-036'){
   const G=window.__G,X=window.__fixture,p=G.player,cam=G.cameraRead,canvas=document.getElementById('game');
   X.rects.clear();Object.assign(p,{x:-90,z:-90,h:0,vh:0,speed:0});G.syncBike(p,0);
   const [hidden,rival,police,dead,calm]=G.enemies;
   for(const u of G.enemies){u.state='fallen';u.b.fallen=true;u.fireCd=999;}
   function place(u,x,z,state='chase',force=false){Object.assign(u,{state,hp:40,police:force,fireCd:999,lostT:0});
     Object.assign(u.b,{x,z,y:0,h:0,vh:0,speed:0,fallen:false});}
   place(hidden,-90,-74);place(rival,-86,-78);place(police,-90,-116,'chase',true);place(dead,-90,-94,'tumbled');
   if(calm){place(calm,-92,-87,'guard');calm.g={alert:false};}
   X.addRect(-90.50,-89.50,-81.4,-80.5);
   const car=G.traffic.find(t=>t.c&&!t.dead);assert(car,'an actual city car');
   G.traffic.splice(0,G.traffic.length,car);Object.assign(car,{x:-85,z:-90,y:0,h:0,speed:0,hp:30});
   const model={root:new official.Group()},dude={model,r:{h:-85,a:-96,b:-72},x:-91,hp:28,markGeneration:1};
   model.root.position.set(-91,0,-85);G.PEDS.push(dude);
   const tap=id=>{
     canvas.dispatch('pointerdown',{button:2,pointerId:id,pointerType:'mouse',clientX:468,clientY:307,preventDefault:nop});
     K.get('pointerup')({button:2,pointerType:'mouse',pointerId:id,clientX:468,clientY:307});return cam().target;};
   const y0=cam().yaw,p0=cam().pitch,h0=p.h;
   assert.equal(tap(55),rival,'near wall/hidden enemies are not accepted; chasing rival comes before closer car or walker');
   police.b.z=-98; // swap distances after first lock; snapshot order remains stable.
   assert.equal(tap(56),police,'hostile police, including behind the bike');
   assert.equal(tap(57).actor,car,'after hostiles, cycle to vehicle');
   assert.equal(tap(58).actor,dude,'civilian last');
   assert(tap(59)===police||cam().target===rival,'a new round snapshots distance order once');
   assert.equal(cam().yaw,y0);assert.equal(cam().pitch,p0);assert.equal(p.h,h0);assert.equal(cam().follow,0);
   K.get('keydown')({code:'KeyQ',preventDefault:nop,repeat:false});
   rival.state=police.state='fallen';dead.state='tumbled';car.dead=true;dude.down=true;
   assert.equal(tap(60),null,'map geometry and obscured actor are never a target');
   now+=50;raf.shift()();
   assert(document.getElementById('worldLock').hidden,'no red marker without a target');
   assert.equal(document.getElementById('aimDot').style.left,'50%');assert.equal(document.getElementById('aimDot').style.top,'50%');
   G.traffic.length=0;G.PEDS.length=0;
   assert(!G.gameMarkValid(car.markHandle,p,true)&&!G.gameMarkValid(dude.markHandle,p,true),'despawn invalidates actor handle');
   console.log('ok: real RMB press/release selects visible hostile/police/car/civilian in order, no wall or riding camera turn');return;
 }
 if(scenario==='forest-036'){
   const G=window.__G,X=window.__fixture,p=G.player;
   const trees=G.TREESPOTS.filter(t=>t.forest36),species=new Set(trees.map(t=>t.k));
   if(hash==='#race'){
     assert(trees.length>=825&&trees.length<2200&&species.size>=9,JSON.stringify({spots:trees.length,species:[...species]}));
     for(const t of trees){
       let near=Infinity;
       const ps=G.track.pts;for(let i=1;i<ps.length;i++){
         const a=ps[i-1],b=ps[i],x=b.x-a.x,z=b.z-a.z,f=Math.min(1,Math.max(0,((t.x-a.x)*x+(t.z-a.z)*z)/(x*x+z*z)));
         near=Math.min(near,(t.x-a.x-x*f)**2+(t.z-a.z-z*f)**2);}
       assert(near>G.track.halfW**2,'forest scenery never intrudes on race lanes '+JSON.stringify([t.x,t.z,near]));
     }
     console.log('ok: race scenery distribution',JSON.stringify({spots:trees.length,species:species.size}));return;
   }
   const proxies=['Grove:far-pine','Grove:far-broadleaf'].map(k=>G.groveLow036(k));
   assert(proxies.every(q=>q.length===1&&q[0].geo.attributes.position.count/3<300&&q[0].far),'distant proxies are one bounded triangular batch each');
   const m=G.CITY_PASS,pass=G.scene.getObjectByName('CityMountainLink'),gates=pass.children.filter(o=>o.userData.passGate);
   assert.equal(gates.length,2);assert(gates.every(g=>g.userData.halfClear>m.road&&g.children.filter(o=>o.name.includes('Wayfinding')).length===2));
   assert.equal(G.SKYLINE036.length,70);
   for(const [x,z,w] of G.SKYLINE036){
     assert(G.skylineOutside036(x,z,w));
     for(const u of m.points)assert(Math.abs(x-u.x)>w*.5+m.shoulder+8||Math.abs(z-u.z)>w*.5+m.shoulder+8,'every skyline bbox clear of entire carried road/corridor');
     assert(Math.abs(x)>217+w*.5||Math.abs(z)>217+w*.5,'skyline bounds never reach city corners');}
   const ray=new official.Raycaster(),up=new official.Vector3(0,1,0);G.scene.updateMatrixWorld(true);
   for(const gate of gates)for(const f of [-.83,-.44,0,.44,.83]){
     const pt=gate.localToWorld(new official.Vector3(f*m.road,.10,0));
     const inside=ray.set(pt,up);
     const hits=ray.intersectObjects(G.STATIC.children,true);
     assert(!hits.some(h=>h.distance<4.25),'no solid decorative blocker across either entrance');
     assert(!X.blocked(pt.x,pt.z,.40),'actual physics also leaves mouth drivable');
   }
   for(const gate of gates)for(const sign of [-1,1]){
     const p=gate.localToWorld(new official.Vector3(sign*(gate.userData.halfClear+.50),.22,0));
     assert(X.blocked(p.x,p.z,.07),'decorative pier matches a physical post, not a fake wall');}

   assert(trees.length>=225&&trees.length<575&&species.size>=10);
   for(const t of trees)assert(X.cityPassProbe(t.x,t.z).d>7.06,'trees and brush clear of the paved road');
   assert(X.blocked(-407,-140,.6),'true western bounds remain physically closed off the road');
   // Actual fallback is visible before the pack arrives and must steer too.
   assert(p.tailMount.parent===p.body&&p.tg.parent===p.tailMount&&p.body.getObjectByName('RearFender:fixed'));
   p.steer=.91;p.speed=9;
   for(let q=0;q<38;q++)G.syncBike(p,1/60);
   assert(p.wheels[0].rotation.y>.1&&Math.abs(p.wheels[0].rotation.y-p.bar.rotation.y)<1e-9);
   assert(Math.abs(p.fixedAxles[0].rotation.y-p.bar.rotation.y)<1e-9&&p.fixedAxles[0].rotation.x===0);
   const fork=p.body.getObjectByName('FrontFork:original-surfaces');
   assert(fork&&p.nativeFork038.group===fork&&p.nativeFork038.pieces.length===1&&fork.children.every(o=>o.userData.originalFork038));
   assert(!p.body.getObjectByName('FrontFork:anchored-crown')&&!p.body.getObjectByName('FrontFork:telescoping-stanchions'));
   assert(Math.abs(p.nativeFork038.yaw-p.bar.rotation.y)<.0015,'only original fallback-angle tubes steer');
   for(const style of ['chopper','bobber','bagger']){
     const b=X.makeBike({style,tank:0x202021});b.x=9;b.z=-93;b.steer=-.9;b.speed=8;const g=b.nativeFork038.group;
     assert.equal(g.children.length,1);assert(!b.body.getObjectByName('FrontFork:anchored-crown'));
     assert(!b.body.getObjectByName('FrontFork:telescoping-stanchions')&&b.fixedAxles[0].children.length===(style==='chopper'?0:1));
     for(let j=0;j<50;j++)G.syncBike(b,1/60);
     assert(b.nativeFork038.yaw<-.10&&Math.abs(b.nativeFork038.yaw-b.wheels[0].rotation.y)<.0015&&b.fixedAxles[0].rotation.x===0);
   }
   console.log('ok: 2 navigable gates, genuine physical border and 70 skyline boxes out of all playable shoulders; fallback front and tail mounted',JSON.stringify({spots:trees.length,species:species.size}));return;
 }
 if(scenario==='roster-saved'||scenario==='roster-new'){
   const G=window.__G,original=G.club.members.filter(u=>u.i===9),p=G.player;
   assert(original.length===1&&original[0].rider.legacyHeroArt&&!original[0].rider.shades&&original[0].rider.hair==='long');
   assert(p.rider.hero&&p.rider.referenceLook&&p.rider.hair==='parted'&&p.rider.shades&&p.patchOn,'original full hero patch and identity remain');
   const looks=Array.from({length:12},(_,i)=>G.rosterLook(i)),key=o=>[o.hair,o.hairCol,o.beard,o.bandana,o.shades,o.arms,o.tee,o.jacket,o.jeans].join('|');
   assert(new Set(looks.map(key)).size===12&&!looks.some(u=>key(u)===key(p.rider)));
   if(stored)assert(p.want==='electra'&&p.tank===stored.bike.tank&&G.club.members.length===3,'dedupe and keep saved selected bike');
   else assert(p.want==='fatboy'&&p.tank===0x151518&&G.ownBikeChoice({}).model==='seventy2','new default black Fat Boy; preserve unversioned existing bike');
   const sig=G.rosterLook(9);assert.equal(sig.gloves,true);assert.equal(sig.tee,0xb8b3aa);assert.equal(sig.referenceLook,undefined);
   console.log('ok: '+scenario+', former hero once, twelve distinct deterministic appearances and full patch');return;
 }
 if(scenario==='race-finish'){
   const G=window.__G,X=window.__fixture,p=G.player,TR=G.track;
   const remove=t=>{const actors=t.c?G.CARLIST:G.BIKES,model=t.c||t.b;
     const i=actors.indexOf(model);if(i>=0)actors.splice(i,1);model?.root.removeFromParent();};
   for(const t of G.rTraffic)remove(t);G.rTraffic.length=0;
   const position=(s,lane)=>{const a=G.raceTrafficPose(s,lane,1);
     Object.assign(p,{x:a.x,z:a.z,h:a.h,vh:a.h,speed:0});TR.ti=X.trackNear(a.x,a.z,Math.floor(s/2));G.syncBike(p,0);X.resetTrail(G.club);};
   position(TR.len-55,3.95);const initial=[];
   for(let i=0;i<32;i++){const t=G.spawnRaceCar(TR.len-245-i*8,i%2?1:-1,'car');assert(t,'clear seeded spawn '+i);initial.push(t);}
   const seen=[];
   for(const d of [94,83,72,61,50,39]){const t=G.spawnRaceCar(TR.len-d,1,'car');if(t&&Math.hypot(t.x-p.x,t.z-p.z)<90)seen.push(t);}
   assert(seen.length>=4,'add actual visible bodies during the finish test');
   let max=0;
   const check=()=>{for(let i=0;i<G.rTraffic.length;i++)for(let j=0;j<i;j++){const a=G.rTraffic[i],b=G.rTraffic[j];max=Math.max(max,X.raceBodyDepth(a,a,b));}};
   const tick=(step=50)=>{now+=step;raf.shift()();check();};
   check();assert(max<1e-7);
   for(let t=0;t<80;t++)tick();assert(max<1e-7,'0.33 reproduced 76 finish overlaps at this stage');
   position(TR.len-31,3.95);tick();
   const old=G.rTraffic.map(a=>[a,a.s]);K.get('keydown')({code:'KeyP',preventDefault:nop,repeat:false});
   for(let t=0;t<14;t++)tick();assert(old.every(([a,s])=>a.s===s),'pause parks CPU traffic, no resume-stack');
   K.get('keydown')({code:'KeyP',preventDefault:nop,repeat:false});tick();
   assert(max<1e-7&&G.rTraffic.every(a=>a.s<TR.len-4.99)&&seen.every(a=>G.rTraffic.includes(a)),'visible bodies never despawn or stack under the finish arch');
   console.log('ok: 32 actors, both directions, actual finish frame, pause and resume, no SAT depth',JSON.stringify({max,remaining:G.rTraffic.length}));return;
 }
 if(scenario==='city-pass'){
   const G=window.__G,X=window.__fixture,p=G.player,v=G.CITY_PASS,orig=G.club.members[0];
   const pass=G.scene.getObjectByName('CityMountainLink');assert(pass&&pass.children.length<65&&v.points.length>90);
   assert(X.districtOf(v.first.x,v.first.z)==='home'&&X.districtOf(v.last.x,v.last.z)==='down');
   let top=0,grade=0;for(let i=0;i<v.points.length;i++){
     const q=v.points[i],h=G.groundY(q.x,q.z);top=Math.max(top,h);
     if(i){const prev=v.points[i-1];grade=Math.max(grade,Math.abs(h-G.groundY(prev.x,prev.z))/Math.max(.01,q.s-prev.s));}
     assert(q.x>-217||G.onCityPass(q.x,q.z),'same world boundary contains the whole road');
   }
   assert(top>20&&grade<.62);
   const mission0=G.setMission(2)||G.mission;assert(mission0);
   G.traffic.length=0;
   for(const u of G.enemies){u.g.alert=true;u.state='guard';u.fireCd=999;Object.assign(u.b,{x:191,z:189,speed:0});}
   const police=G.POL;
   const set=(key,on)=>on?K.get('keydown')({code:key,preventDefault:nop,repeat:true}):K.get('keyup')({code:key});
   const put=(q,h)=>{Object.assign(p,{x:q.x,z:q.z,h,vh:h,speed:0,steer:0});G.syncBike(p,0);X.resetTrail(G.club);};
   put(v.first,v.first.h);Object.assign(orig.b,{x:v.first.x+3,z:v.first.z+1.6,h:v.first.h,vh:v.first.h,speed:0});
   const follow=(dir)=>{
     let ix=dir===1?0:v.points.length-1;
     for(let frame=0;frame<1650;frame++){
       let nr=Infinity;
       for(let i=Math.max(0,ix-9);i<Math.min(v.points.length,ix+10);i++){
         const q=v.points[i],d=Math.hypot(q.x-p.x,q.z-p.z);if(d<nr){nr=d;ix=i;}
       }
       const stop=dir===1?v.last:v.first;
       if(Math.hypot(stop.x-p.x,stop.z-p.z)<3.2){for(const k of ['KeyW','KeyA','KeyD'])set(k,false);return {frame,ix,crewGap:Math.hypot(orig.b.x-p.x,orig.b.z-p.z)};}
       const aim=v.points[Math.max(0,Math.min(v.points.length-1,ix+dir*3))],
         abs=Math.atan2(aim.x-p.x,aim.z-p.z),err=Math.atan2(Math.sin(abs-p.h),Math.cos(abs-p.h));
       set('KeyA',err>.075);set('KeyD',err<-.075);set('KeyW',p.speed<(Math.abs(err)>.45?7.9:12.5));
       now+=50;raf.shift()();
       assert(window.__G.player===p&&window.__G.POL===police&&window.__G.mission===mission0&&G.club.members.includes(orig)&&location.hash==='','rider, pursuit, mission, club remain same objects');
       assert(G.hullDepth(p,p.x,p.z,p.lean.rotation.z)<.038&&!p.fallen,'continuous collision-safe travel '+JSON.stringify({x:p.x,z:p.z,ix,frame}));
     }throw Error('route not reached '+JSON.stringify({ix,x:p.x,z:p.z,h:p.h}));
   };
   const out=follow(1);
   // Pause and turn around in the exit neighborhood; this does not reload or reset gameplay.
   for(let t=0;t<65;t++){set('KeyW',false);now+=50;raf.shift()();}
   assert(X.districtOf(p.x,p.z)==='down');
   const end=v.last,rev=end.h+Math.PI;Object.assign(p,{h:rev,vh:rev,steer:0,speed:0});
   const back=follow(-1);
   assert(X.districtOf(p.x,p.z)==='home'&&G.mode==='city'&&G.renderStatus().errors===0);
   console.log('ok: same-city west pass round trip with real control events',JSON.stringify({top,grade,out,back}));return;
 }

 if(scenario){
   const G=window.__G,X=window.__fixture,p=G.player,club=G.club;
   G.traffic.length=0;X.rects.clear();
   for(const u of G.enemies){u.g.alert=true;u.state='guard';u.fireCd=99;Object.assign(u.b,{x:190,z:190,speed:0});}
   club.members.length=0;const unit=X.makeUnit(0,'bagger');unit.state='member';club.members.push(unit);
   const b=unit.b,place=(o,x,z,h,speed)=>{Object.assign(o,{x,z,h,vh:h,speed,steer:0});G.syncBike(o,0);};
   const frame=(n=1)=>{for(let i=0;i<n;i++){now+=50;raf.shift()();assert(G.renderStatus().errors===0,'full frame remains operational');}};
   const put=(px,pz,bx,bz,sp)=>{place(p,px,pz,0,sp);place(b,bx,bz,0,0);X.resetTrail(club);};
   const distance=()=>Math.hypot(b.x-p.x,b.z-p.z),check=()=>assert(club.members.includes(unit)&&unit.hp===unit.maxHp,'intact member kept, no teleport or false crash');
   if(scenario==='straight'){
     put(-90,-110,-90,-165,32);const start=b.z;
     K.get('keydown')({code:'KeyW',preventDefault:nop,repeat:false});
     frame(20);const gap=distance();frame(60);check();
     assert(distance()<gap-13&&b.z>start+75&&b.speed>35,'fast direct regroup, no backwards snap '+[gap,distance(),b.z,b.speed]);
   }else if(scenario==='wall'){
     put(-90,-104,-90,-114,3.55);X.addRect(-94,-85,-112.5,-112);
     const d0=distance();let maxDepth=0,sawSide=false;
     for(let i=0;i<250;i++){
       p.speed=i<120?3.55:0;frame();check();
       const q=G.hullDepth(b,b.x,b.z,b.lean.rotation.z);maxDepth=Math.max(maxDepth,q);sawSide||=Math.abs(b.x+90)>2.0;
     }
     assert(maxDepth<1e-6&&sawSide&&distance()<17&&d0<17,'takes a side around wall and rejoins '+[maxDepth,sawSide,distance()]);
   }else{
     put(-90,-151,-90,-173,14);
     for(const [x,z,w,k] of [[-84,-145,-36,-96],[-84,-84,-36,-36],[-24,-84,24,-36]])X.addRect(x,w,z,k);
     const goals=[[-90,-92],[-30,-92],[-30,-30],[30,-30]];
     let i=0,step=0,most=distance();
     for(;i<goals.length&&step<500;step++){
       const [x,z]=goals[i],v=Math.hypot(x-p.x,z-p.z);if(v<1.4){i++;continue;}
       const h=Math.atan2(x-p.x,z-p.z);p.h=p.vh=h;p.speed=14.2;frame();check();most=Math.max(most,distance());
       assert(G.hullDepth(b,b.x,b.z,b.lean.rotation.z)<1e-6,'turn around buildings without clipping');
     }
     assert.equal(i,goals.length,'scripted leader finishes three corners');p.speed=0;
     for(let k=0;k<180;k++){frame();check();}
     assert(distance()<15&&most<77,'corner route plus stopped regroup '+[most,distance(),b.x,b.z]);
   }
   console.log('ok: real city frame convoy '+scenario,JSON.stringify({gap:distance(),member:unit.state,hp:unit.hp}));
   return;
 }
 const old=window.__G.player.z;
 K.get('keydown')({code:'KeyW',preventDefault:nop,repeat:false});
 for(let i=0;i<(hash==='#mountain'?110:21);i++){const fn=raf.shift();assert(fn,'animation frame scheduled');now+=100;fn();}
 K.get('keyup')({code:'KeyW'});
 assert(renders>=21);
 assert(window.DBG&&window.DBG.fps<12&&window.DBG.fps>9,'F3 is wall time, not capped sim delta');
 if(hash!=='#race')assert(Math.abs(window.__G.player.z-old)>.3,'input advances along the route');
 if(hash==='#mountain'){assert.equal(window.__G.mode,'mountain');assert(window.__G.player.y>10&&window.__G.scene.getObjectByName('MountainPass'));}
 if(!hash){
   const camera=window.__G.cameraRead,canvas=document.getElementById('game');
   canvas.dispatch('pointerdown',{button:2,pointerId:3,pointerType:'mouse',clientX:400,clientY:300,preventDefault:nop});
   K.get('pointermove')({pointerId:3,clientX:496,clientY:325});
   assert(camera().drag&&Math.abs(camera().yaw)>.5);
   K.get('pointerup')({pointerType:'mouse',button:2,pointerId:3});
   for(let i=0;i<50;i++){now+=50;raf.shift()();}
   assert(!camera().drag&&Math.abs(camera().yaw)<.002,'camera recenters after right mouse release');
   K.get('pointermove')({target:canvas,pointerType:'mouse',clientX:550,clientY:300,buttons:0,movementX:120,movementY:20});
   assert(!camera().drag&&Math.abs(camera().yaw)>.6,'hover movement rotates without button or browser capture');
   K.get('keydown')({code:'KeyQ',preventDefault:nop,repeat:false});assert.equal(camera().yaw,0);
   const G=window.__G,t=G.traffic.find(t=>t.c);
   const p=G.player,dir=new official.Vector3();assert(!document.getElementById('aimDot').classList.contains('active'),'normal riding has no live aim reticle');
   const held=G.camera.getWorldDirection(dir).y;
   K.get('pointermove')({target:canvas,pointerType:'mouse',clientX:500,clientY:244,buttons:0,movementX:0,movementY:-45});
   for(let i=0;i<9;i++){now+=40;raf.shift()();}
   assert(G.camera.getWorldDirection(dir).y>held+.03,'physical mouse up raises world gaze on bike');
   K.get('keydown')({code:'KeyQ',preventDefault:nop,repeat:false});
   const e1=G.enemies[0],e2=G.enemies[1],old1=[e1.b.x,e1.b.z],old2=[e2.b.x,e2.b.z];
   e1.b.x=e2.b.x=p.x;e1.b.z=p.z+29;e2.b.z=p.z-34;const es1=e1.state,es2=e2.state;e1.state=e2.state='chase';e1.fireCd=e2.fireCd=999;
   const tap=(id,d=0)=>{
     canvas.dispatch('pointerdown',{button:2,pointerId:id,pointerType:'mouse',clientX:403,clientY:313,preventDefault:nop});
     K.get('pointermove')({pointerType:'mouse',pointerId:id,buttons:2,clientX:403+d,clientY:315});
     K.get('pointerup')({button:2,pointerId:id,pointerType:'mouse',clientX:403+d,clientY:315});
   };
   tap(11,4);assert(camera().aim&&camera().target===e1,'first click selects visible nearest front');
   tap(12,5);assert(camera().target===e2,'repeat short RMB selects target behind');
   tap(13,39);assert(camera().target===e2,'drag or jitter is not a repeat click');
   now+=42;raf.shift()();
   assert(!document.getElementById('worldLock').hidden&&document.getElementById('aimDot').classList.contains('active'),'separate red mark plus large reticle enabled by tap alone');
   assert.equal(camera().follow,0,'rear aiming never redirects the riding camera or bike');
   K.get('keydown')({code:'KeyQ',preventDefault:nop,repeat:false});
   assert(!camera().aim&&camera().target===null);
   tap(15);for(let i=0;i<57;i++){now+=50;raf.shift()();}
   assert(!camera().aim&&!document.getElementById('aimDot').classList.contains('active'),'tap times out with no nearby pursuit');
   canvas.dispatch('pointerdown',{button:2,pointerId:22,pointerType:'mouse',clientX:400,clientY:300,preventDefault:nop});
   for(let i=0;i<14;i++){now+=40;raf.shift()();}assert(camera().aim,'held right button activates independently of tap');
   for(let i=0;i<70;i++){now+=40;raf.shift()();}assert(camera().aim,'held mark does not expire before release');
   K.get('pointerup')({button:2,pointerId:22,pointerType:'mouse'});
   for(let i=0;i<57;i++){now+=50;raf.shift()();}assert(!camera().aim,'releasing hold eventually clears the mark');
   [e1.b.x,e1.b.z]=old1;[e2.b.x,e2.b.z]=old2;e1.state=es1;e2.state=es2;
   Object.assign(t,{mode:'controlled',x:-90,z:-90,h:0,speed:0});G.DRIVE.car=t;
   Object.assign(G.WR,{on:true,ph:'car'});
   G.player.ch={root:new official.Group()};G.player.offBike=true;
   for(let i=0;i<3;i++)K.get('keydown')({code:'KeyC',preventDefault:nop,repeat:false});
   now+=50;raf.shift()();assert(camera().mode===3&&!document.getElementById('cockpit').hidden&&!t.c.g.visible,'cockpit shows road not car mesh occlusion');
   assert(t.c.cockpit?.wheel.children.length>=4&&t.c.cockpit.g.visible,'3D wheel in the cockpit');
   assert.equal(t.c.cockpit.mirrors.length,1,'one central rear-view camera, no interior duplicate');
   if(faults){
     const state0=G.renderStatus(),direct0=direct;
     assert(state0.post&&post>0);
     mirrorFail=true;
     for(let i=0;i<4;i++){now+=50;raf.shift()();}
     assert(!G.renderStatus().mirror&&G.renderStatus().post&&direct>direct0&&G.renderer.getRenderTarget()===null,
       'a failed optional mirror pass restores primary view, target and post processing');
     const d1=direct;postFail=true;now+=50;raf.shift()();
     assert(!G.renderStatus().post&&direct>d1&&G.renderStatus().last==='main-pass','postprocess failure falls back during that frame');
     const before=G.player.z,seen=renders;
     lost=true;let owned=false;canvas.dispatch('webglcontextlost',{preventDefault:()=>{owned=true;}});
     K.get('keydown')({code:'KeyW',preventDefault:nop,repeat:false});
     for(let i=0;i<8;i++){now+=50;raf.shift()();}
     K.get('keyup')({code:'KeyW'});
     assert(owned&&G.renderStatus().lost&&renders===seen&&G.player.z===before&&!document.getElementById('renderState').hidden,
       'context loss preserves game and reports it while waiting');
     lost=false;canvas.dispatch('webglcontextrestored',{});now+=50;raf.shift()();
     assert(!G.renderStatus().lost&&renders>seen&&reset>=2&&document.getElementById('renderState').hidden,
       'one scene fallback frame after restore, no game reload');
   }
   const g0=G.camera.quaternion.clone();
   canvas.dispatch('pointerdown',{pointerType:'mouse',pointerId:7,button:2,clientX:200,clientY:220,preventDefault:nop});
   K.get('pointermove')({pointerId:7,buttons:2,clientX:345,clientY:237});
   now+=50;raf.shift()();assert(G.camera.quaternion.angleTo(g0)>.5,'right drag outside canvas moves the actual cockpit gaze');
   let contextBlocked=false;canvas.dispatch('contextmenu',{preventDefault:()=>{contextBlocked=true;}});
   assert(contextBlocked,'no browser right-click menu inside the live game');
   K.get('pointerup')({pointerId:7,button:2,pointerType:'mouse'});
   for(let i=0;i<50;i++){now+=50;raf.shift()();}
   assert(!camera().drag&&Math.abs(camera().yaw)<.002,'cockpit releases and recenters');
   K.get('keydown')({code:'KeyC',preventDefault:nop,repeat:false});
   now+=50;raf.shift()();assert(camera().mode===0&&document.getElementById('cockpit').hidden&&t.c.g.visible,'leaving cockpit restores car body');
 }
 console.log('ok: boot, start, input and real FPS counter:',hash||'city');
}
if(process.argv.includes('--edges-037')){run('','edges-037');run('#bench','edges-037');run('#race','edges-037');run('#mountain','edges-037');}
else if(process.argv.includes('--targets-036'))run('','targets-036');
else if(process.argv.includes('--forest-036')){run('','forest-036');run('#race','forest-036');}
else if(rosterTest){for(const scene of ['roster-new','roster-saved'])run('',scene);}
else if(cityPassTest)run('','city-pass');
else if(raceTrafficTest)run('#race','race-finish');
else if(convoyTest){for(const scenario of ['straight','wall','corners'])run('',scenario);}
else for(const mode of (faults?['']:['', '#race', '#bench', '#mountain']))run(mode);
