import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';

assert(process.argv[2],'Give a local copy of the official Three.js r186 module; no network calls are made.');
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const moduleText=src.split('<script type="module">')[1].split('</script>')[0]
  .split('\n').filter(l=>!l.startsWith('import ')).join('\n');
const official=await import('data:text/javascript;base64,'+fs.readFileSync(resolve(process.argv[2])).toString('base64'));
const nop=()=>{},faults=process.argv.includes('--render-faults'),convoyTest=process.argv.includes('--convoy');
function run(hash,scenario='') {
 const elements=new Map(), raf=[], K=new Map();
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
 const ctx={T,GLTFLoader:null,SkeletonUtils:null,EffectComposer:faults?Composer:null,RenderPass:faults?Pass:null,ShaderPass:faults?Pass:null,UnrealBloomPass:faults?Pass:null,window,location,document,
   innerWidth:1280,innerHeight:800,devicePixelRatio:1,navigator:{maxTouchPoints:0},performance:{now:()=>now},Math:math,
   setTimeout:nop,clearTimeout:nop,setInterval:nop,requestAnimationFrame(fn){raf.push(fn);},localStorage:{getItem:()=>null,removeItem:nop,setItem:nop},
   addEventListener(type,fn){K.set(type,fn);},console:{warn:nop,log:nop}};
 vm.runInNewContext(scenario?moduleText.replace('window.__G={','window.__fixture={rects,addRect,makeUnit,resetTrail};window.__G={'):moduleText,ctx,{filename:'index.html:module'});
 assert(window.__G?.player&&renders>0,hash||'city first frame');
 document.getElementById(hash==='#mountain'?'bMountain':hash==='#race'?'bRace':'bNew').click();
 document.getElementById('dbg').style.display='block';
 if(scenario){
   const G=window.__G,X=window.__fixture,p=G.player,club=G.club;
   G.traffic.length=0;X.rects.clear();
   for(const u of G.enemies){u.g.alert=true;u.state='guard';u.fireCd=99;Object.assign(u.b,{x:190,z:190,speed:0});}
   const unit=X.makeUnit(0,'bagger');unit.state='member';club.members.push(unit);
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
   e1.b.x=e2.b.x=p.x;e1.b.z=p.z+29;e2.b.z=p.z-34;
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
   [e1.b.x,e1.b.z]=old1;[e2.b.x,e2.b.z]=old2;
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
if(convoyTest){for(const scenario of ['straight','wall','corners'])run('',scenario);}
else for(const mode of (faults?['']:['', '#race', '#bench', '#mountain']))run(mode);
