/* ===== Ступень 1 · детали города через инстансинг =====
   Фасады получают пожарные лестницы, кондиционеры, кронштейны карнизов, витрины с маркизами,
   на крышах — антенны и баки; вертикальные вывески на русском, провода через улицу,
   надземные пешеходные переходы. Одинаковые детали — InstancedMesh, разные — склеены
   в одну геометрию на материал. Генератор с фиксированным seed: одни и те же дома
   получают одни и те же детали. */
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

export function buildCity1(ctx){
  const {THREE,BLD,P,blocked,addRect,inRiver,districtOf,seed=1939}=ctx;
  const R=rng(seed),rnd=(a,b)=>a+R()*(b-a),chance=p=>R()<p,pick=a=>a[Math.floor(R()*a.length)];
  const group=new THREE.Group();group.name='Stage1:city';
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),O=new THREE.Object3D(),Q=new THREE.Quaternion(),UP=V(0,1,0);
  // в игре цвета не переводятся в линейные сами (ColorManagement выключен)
  const lin=c=>THREE.ColorManagement.enabled?new THREE.Color(c):new THREE.Color(c).convertSRGBToLinear();
  const std=(c,r,m,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:r,metalness:m},o));
  const MAT={iron:std(0x1e1e22,.62,.55),ac:std(0x6a6966,.6,.3),antenna:std(0x3c3d42,.5,.6),tank:std(0x4a4744,.85,.15),
    bracket:std(0x45404a,.9,0),frame:std(0x141316,.5,.4),
    glass:std(0x05070a,.06,.55,{emissive:new THREE.Color(0x3a2410),emissiveIntensity:.22,envMapIntensity:.45}),
    awning:std(0xffffff,.9,0),wire:std(0x0c0c0e,.7,.2),deck:std(0x34353b,.85,.15),rail:std(0x1f272c,.55,.45)};

  /* сборка геометрии из боксов в локальных координатах */
  const boxG=(w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx||ry||rz)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));return g.translate(x,y,z);};
  const merge=gs=>{const g=mergeGeometries(gs.map(x=>x.index?x:x),false);gs.forEach(x=>x.dispose());return g;};

  /* фасады: нормаль наружу, касательная вдоль стены */
  const faces=b=>[[1,0],[-1,0],[0,1],[0,-1]].map(([nx,nz])=>{
    const L=nx?b.d:b.w,off=nx?b.w/2:b.d/2,cx=b.x+nx*off,cz=b.z+nz*off,bc=nx?Math.round(b.x/P)*P:Math.round(b.z/P)*P,pos=nx?cx:cz;
    return {b,nx,nz,L,cx,cz,tx:-nz,tz:nx,yaw:Math.atan2(nx,nz),street:Math.abs(pos-bc)>14.5,shop:b.shop===(nx>0?'px':nx<0?'nx':nz>0?'pz':'nz')};});
  /* точка на фасаде: s — вдоль стены, y — высота, out — от стены */
  const at=(f,s,y,out)=>V(f.cx+f.tx*s+f.nx*out,y,f.cz+f.tz*s+f.nz*out);

  const inst={};const put=(k,p,yaw,sx=1,sy=1,sz=1,col)=>{(inst[k]=inst[k]||[]).push([p,yaw,sx,sy,sz,col]);};
  const merged=new Map();const add=(m,g)=>{if(!merged.has(m))merged.set(m,[]);merged.get(m).push(g);};
  const stats={buildings:0,fire:0,ac:0,brackets:0,shop:0,signs:0,wires:0,bridges:0,antenna:0,tanks:0};

  /* ---------- прототипы ---------- */
  const PROTO={
    // площадка пожарной лестницы (этаж): настил, перила, боковины
    fireDeck:merge([boxG(3.4,.07,1.15,0,0,.6),boxG(3.4,.05,.05,0,1,1.17),boxG(3.4,.04,.04,0,.5,1.17),
      boxG(.05,1,.05,-1.7,.5,1.17),boxG(.05,1,.05,1.7,.5,1.17),boxG(.05,1,.05,0,.5,1.17),
      boxG(.04,.04,1.15,-1.7,1,.6),boxG(.04,.04,1.15,1.7,1,.6),boxG(.04,.04,1.15,-1.7,.5,.6),boxG(.04,.04,1.15,1.7,.5,.6),
      boxG(.05,.05,.9,-1.5,-.25,.45,0,0,0),boxG(.05,.05,.9,1.5,-.25,.45)]),
    // марш между этажами: косоуры и ступени
    fireStair:(()=>{const gs=[],a=Math.atan2(4,2.6),len=Math.hypot(4,2.6);
      for(const z of [.28,.82])gs.push(boxG(len,.06,.05,0,0,z,0,0,a));
      for(let k=1;k<12;k++){const t=k/12-.5;gs.push(boxG(.09,.03,.56,t*2.6,t*4,.55));}
      gs.push(boxG(len,.04,.04,0,.85,.84,0,0,a));
      return merge(gs).translate(0,2,0);})(),
    ac:merge([boxG(.82,.56,.5,0,0,.25),new THREE.CylinderGeometry(.19,.19,.03,8).rotateX(Math.PI/2).translate(.14,0,.51),
      boxG(.06,.25,.3,-.3,-.38,.2),boxG(.06,.25,.3,.3,-.38,.2)]),
    bracket:merge([boxG(.16,.34,.36,0,0,.18),boxG(.16,.1,.2,0,-.21,.1)]),
    glass:boxG(2.7,2.35,.06,0,1.5,.10),
    frame:merge([boxG(2.95,.12,.22,0,2.73,.11),boxG(2.95,.18,.26,0,.3,.13),boxG(.1,2.5,.2,-1.42,1.5,.10),boxG(.1,2.5,.2,1.42,1.5,.10),boxG(.05,2.3,.08,0,1.5,.14)]),
    awning:boxG(2.95,.06,1.05,0,3.05,.52,.32,0,0),
    antenna:merge([boxG(.06,1,.06,0,.5,0),boxG(.9,.03,.03,0,.82,0),boxG(.6,.03,.03,0,.65,0),boxG(.4,.03,.03,0,.5,0,0,Math.PI/2,0)]),
    tank:merge([new THREE.CylinderGeometry(.75,.75,1.5,12).translate(0,1.05,0),boxG(1.4,.3,1.4,0,.15,0)]),
    vent:merge([boxG(.7,.55,.7,0,.28,0),boxG(.9,.06,.9,0,.6,0)])};

  /* ---------- фасады и крыши ---------- */
  for(const b of BLD){
    if(b.dist==='port'||b.h<6)continue;stats.buildings++;
    const floors=Math.floor((b.h-2)/4),top=b.h+.3;
    for(const f of faces(b)){
      if(!f.street)continue;
      // кронштейны под карнизом у невысоких кирпичных домов
      if(!b.tower&&b.h<=16){for(let s=-f.L/2+.6;s<=f.L/2-.6;s+=1.35){put('bracket',at(f,s,top-.42,0),f.yaw);stats.brackets++;}}
      // кондиционеры под окнами
      for(let k=1;k<=floors;k++){const n=Math.floor(f.L/7*rnd(.2,1.1));for(let i=0;i<n;i++){const s=rnd(-f.L/2+.8,f.L/2-.8),y=.3+4*k+.55;if(y>top-1.2)break;put('ac',at(f,s,y,0),f.yaw);stats.ac++;}}
      // витрины на первом этаже (не у магазинов со своей витриной и не в районе Vultures)
      if(!f.shop&&b.dist!=='vult'&&f.L>=8&&chance(.62)){const n=Math.floor((f.L-1.6)/3.1),s0=-(n-1)*3.1/2;const col=lin(pick([0x7a1e1e,0x1f4d35,0x1f2f55,0x5a3a22,0x262626,0x8a4a14,0x4a1f3a]));
        for(let i=0;i<n;i++){const p=at(f,s0+i*3.1,.3,0);put('glass',p,f.yaw);put('frame',p,f.yaw);if(chance(.75))put('awning',p,f.yaw,1,1,1,col);stats.shop++;}}
    }
    // пожарная лестница на одной боковой уличной стене
    if(b.h>=12&&chance(.42)){const fs=faces(b).filter(f=>f.street&&f.L>=7&&!f.shop);if(fs.length){const f=pick(fs),s=rnd(-f.L/2+2,f.L/2-2);
      for(let k=1;k<=floors;k++){const y=.3+4*k;if(y>top-1.6)break;put('fireDeck',at(f,s,y,0),f.yaw);if(y+4<=top-1.6)put('fireStair',at(f,s,y,0),f.yaw);stats.fire++;}}}
    // крыша: антенны, баки, вентиляция
    const roof=(n,k,sc)=>{for(let i=0;i<n;i++){const p=V(b.x+rnd(-b.w/2+1.2,b.w/2-1.2),top+.9,b.z+rnd(-b.d/2+1.2,b.d/2-1.2));put(k,p,rnd(0,6.28),1,sc?rnd(2.5,5.5):1,1);stats[k==='antenna'?'antenna':'tanks']++;}};
    if(chance(.5))roof(1+Math.floor(rnd(0,2)),'antenna',true);
    if(b.tower&&chance(.55))roof(1,'tank');
    if(chance(.6))roof(1+Math.floor(rnd(0,3)),'vent');
  }

  /* ---------- вертикальные вывески на русском ---------- */
  const WORDS=['АПТЕКА','БАР','КАФЕ','ГАРАЖ','РЕМОНТ','ШИНЫ','МОТЕЛЬ','ПИВО','ТАТУ','ЛОМБАРД','ГРИЛЬ','ЗАПЧАСТИ','ПРОДУКТЫ','ХИМЧИСТКА','ГОСТИНИЦА','ШАУРМА'];
  const COLS=['#ff3b6b','#39e6ff','#ffb21a','#b56bff','#ff6a1a','#5dff9e','#f2f2f2','#ff4040'];
  const CW=128,CH=512,atlas=document.createElement('canvas');atlas.width=CW*8;atlas.height=CH*2;const g2=atlas.getContext('2d'),SLOT=[];
  WORDS.forEach((w,i)=>{const cx=(i%8)*CW,cy=Math.floor(i/8)*CH,col=COLS[i%COLS.length],n=[...w].length,step=Math.min(54,(CH-40)/n),hh=n*step+36;
    g2.fillStyle='#120e16';g2.fillRect(cx+6,cy+4,CW-12,hh);g2.lineWidth=5;g2.strokeStyle=col;g2.strokeRect(cx+10,cy+8,CW-20,hh-8);
    g2.font='700 '+Math.round(step*.92)+'px Oswald, Arial Narrow, Arial, sans-serif';g2.textAlign='center';g2.textBaseline='middle';g2.fillStyle=col;
    [...w].forEach((ch,k)=>g2.fillText(ch,cx+CW/2,cy+26+step*(k+.5)));
    SLOT.push({u0:i%8/8,u1:(i%8+1)/8,v1:1-cy/(CH*2),v0:1-(cy+hh+4)/(CH*2),h:(hh+4)/CH*3.6});});
  const atlasT=new THREE.CanvasTexture(atlas);atlasT.colorSpace=THREE.SRGBColorSpace;atlasT.anisotropy=4;
  const signMat=new THREE.MeshBasicMaterial({map:atlasT,color:new THREE.Color(.92,.92,.92)});
  const signs=[],signFaces=[];for(const b of BLD){if(b.dist==='port'||b.h<8)continue;for(const f of faces(b))if(f.street&&f.L>=8)signFaces.push(f);}
  for(const f of signFaces){if(!chance(.3))continue;const sl=SLOT[Math.floor(R()*SLOT.length)],e=f.L/2-.9,s=chance(.5)?e:-e,y=3.9,h=Math.min(sl.h,f.b.h+.3-y-.4);if(h<1.6)continue;
    const w=.82,pl=(flip)=>{const g=new THREE.PlaneGeometry(w,h),U=g.attributes.uv;for(let i=0;i<U.count;i++){const u=U.getX(i),v=U.getY(i);U.setXY(i,flip?sl.u1-u*(sl.u1-sl.u0):sl.u0+u*(sl.u1-sl.u0),sl.v1-(1-v)*(sl.v1-sl.v0)*(h/sl.h));}return g;};
    // табличка перпендикулярно стене, две стороны
    const m=new THREE.Matrix4().makeRotationY(f.yaw),p=at(f,s,y+h/2,.42+w/2);
    for(const side of [1,-1]){const g=pl(false);g.rotateY(side*Math.PI/2).translate(side*.012,0,0);g.applyMatrix4(m);g.translate(p.x,p.y,p.z);add(signMat,g);}
    for(const yy of [y+.25,y+h-.25]){const g=boxG(.05,.05,.5,0,0,.25).applyMatrix4(m);const q=at(f,s,yy,0);g.translate(q.x,q.y,q.z);add(MAT.iron,g);}
    signs.push({x:p.x+f.nx*.9,y:y+h/2,z:p.z+f.nz*.9,col:COLS[SLOT.indexOf(sl)%COLS.length]});stats.signs++;}

  /* ---------- провода через улицу ---------- */
  const wire=(a,c,sag)=>{const n=14,pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push(V(a.x+(c.x-a.x)*t,a.y+(c.y-a.y)*t-sag*4*t*(1-t),a.z+(c.z-a.z)*t));}
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,.022,3,false);tube.deleteAttribute('uv');tube.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(tube.attributes.position.count*2),2));add(MAT.wire,tube);stats.wires++;};
  const byFace=new Map();for(const b of BLD){if(b.h<8||b.dist==='port')continue;for(const f of faces(b))if(f.street)(byFace.get(f.nx+','+f.nz)||byFace.set(f.nx+','+f.nz,[]).get(f.nx+','+f.nz)).push(f);}
  for(const [k,opp] of [['1,0','-1,0'],['0,1','0,-1']]){const A=byFace.get(k)||[],Bs=byFace.get(opp)||[];
    for(const fa of A){if(!chance(.55))continue;const xa=fa.nx?fa.cx:fa.cz;
      const cand=Bs.filter(fb=>{const xb=fb.nx?fb.cx:fb.cz,gap=xb-xa;if(gap<12||gap>34)return false;
        const a0=(fa.nx?fa.cz:fa.cx)-fa.L/2,a1=a0+fa.L,b0=(fb.nx?fb.cz:fb.cx)-fb.L/2,b1=b0+fb.L;return Math.min(a1,b1)-Math.max(a0,b0)>2;});
      if(!cand.length)continue;const fb=pick(cand);const a0=Math.max((fa.nx?fa.cz:fa.cx)-fa.L/2,(fb.nx?fb.cz:fb.cx)-fb.L/2)+.6,a1=Math.min((fa.nx?fa.cz:fa.cx)+fa.L/2,(fb.nx?fb.cz:fb.cx)+fb.L/2)-.6;
      const hMax=Math.min(fa.b.h,fb.b.h)-.4;if(hMax<7)continue;const nW=1+Math.floor(rnd(0,2.2));
      for(let i=0;i<nW;i++){const t=rnd(a0,a1),t2=t+rnd(-2,2),y1=rnd(6.4,Math.min(hMax,10.5)),y2=rnd(6.4,Math.min(hMax,10.5));
        const pa=fa.nx?V(fa.cx+.05,y1,t):V(t,y1,fa.cz+.05),pb=fa.nx?V(fb.cx-.05,y2,Math.max(a0,Math.min(a1,t2))):V(Math.max(a0,Math.min(a1,t2)),y2,fb.cz-.05);
        if(inRiver((pa.x+pb.x)/2,(pa.z+pb.z)/2,2))continue;wire(pa,pb,rnd(.35,.9));}}}

  /* ---------- надземные пешеходные переходы ---------- */
  const rects=[];const rectOn=(x0,x1,z0,z1)=>{const r=addRect(x0,x1,z0,z1,'prop');if(r)rects.push([r,r.slice(0,4)]);};
  const bridge=(cx,cz,alongX)=>{// alongX: переход идёт по X через дорогу, идущую вдоль Z
    const span=21.6,deckY=6.3,wd=2.2,M4=new THREE.Matrix4().makeRotationY(alongX?0:Math.PI/2).setPosition(cx,0,cz);
    const parts=[[MAT.deck,boxG(span,.28,wd,0,deckY,0)],[MAT.deck,boxG(span,.12,.18,0,deckY+.2,wd/2-.09)],[MAT.deck,boxG(span,.12,.18,0,deckY+.2,-wd/2+.09)]];
    for(const sz of [1,-1]){parts.push([MAT.rail,boxG(span,.06,.06,0,deckY+1.15,sz*(wd/2-.05))]);for(let x=-span/2;x<=span/2;x+=1.2)parts.push([MAT.rail,boxG(.05,1,.05,x,deckY+.65,sz*(wd/2-.05))]);
      for(let x=-span/2+.3;x<span/2;x+=.15*8)parts.push([MAT.rail,boxG(.03,.9,.03,x+.6,deckY+.6,sz*(wd/2-.05))]);}
    // лестничные башни на тротуарах
    for(const sx of [-1,1]){const x0=sx*(span/2);
      parts.push([MAT.iron,boxG(.35,deckY,.35,x0,deckY/2,wd/2-.2)],[MAT.iron,boxG(.35,deckY,.35,x0,deckY/2,-wd/2+.2)]);
      // марш вдоль тротуара: от площадки вниз на 9 м
      const run=9,a=Math.atan2(deckY,run),len=Math.hypot(deckY,run),zc=-wd/2-run/2;
      parts.push([MAT.deck,boxG(1.5,.18,len,x0,deckY/2,zc,-a,0,0)]);
      for(let k=0;k<15;k++){const t=k/15;parts.push([MAT.deck,boxG(1.5,.16,.32,x0,deckY*(1-t)-.02,zc-run*(t-.5))]);}
      for(const sxx of [-.75,.75])parts.push([MAT.rail,boxG(.05,.05,len,x0+sxx,deckY/2+.95,zc,-a,0,0)]);
      parts.push([MAT.iron,boxG(.3,deckY*.75,.3,x0,deckY*.375,zc+run*.25)]);}
    const fix=g=>{g.applyMatrix4(M4);return g;};
    // марши разворачиваем по разные стороны, чтобы не перекрывать вход
    for(const [m,g] of parts)add(m,fix(g));
    for(const sx of [-1,1]){const lx=sx*(span/2),zc=-wd/2-4.5;const c=V(lx,0,zc).applyMatrix4(M4),c2=V(lx,0,wd/2-.2).applyMatrix4(M4);
      const hw=alongX?[.85,4.6]:[4.6,.85];rectOn(c.x-hw[0],c.x+hw[0],c.z-hw[1],c.z+hw[1]);rectOn(c2.x-.3,c2.x+.3,c2.z-.3,c2.z+.3);}
    stats.bridges++;(stats.bridgeAt=stats.bridgeAt||[]).push([cx,cz]);};
  // кандидаты: середина квартала у дороги, оба тротуара свободны
  const cands=[];for(let i=-3;i<3;i++)for(let j=-3;j<=3;j++){const cx=i*P+P/2,cz=j*P;if(j===1)continue;
    for(const off of [-4,4]){const z=cz+off;if(inRiver(cx,z,6))continue;if(Math.hypot(cx-15,z+116)<60||Math.hypot(cx-120,z-120)<50)continue;const d=districtOf(cx,z);if(d==='port'||d==='vult')continue;
      let ok=true;for(const sx of [-1,1])for(let t=-4.8;t<=6;t+=.8){const x=cx+sx*10.8;if(blocked(x,z-5.6+t,.5,true))ok=false;}if(ok)cands.push([cx,z,true]);}}
  for(let i=0;i<cands.length&&stats.bridges<3;i++){const k=Math.floor(R()*cands.length);const c=cands.splice(k,1)[0];if(!c)break;bridge(c[0],c[1],c[2]);}

  /* ---------- InstancedMesh из прототипов ---------- */
  const IMAT={fireDeck:MAT.iron,fireStair:MAT.iron,ac:MAT.ac,bracket:MAT.bracket,glass:MAT.glass,frame:MAT.frame,awning:MAT.awning,antenna:MAT.antenna,tank:MAT.tank,vent:MAT.tank};
  const SHADOW={fireDeck:1,fireStair:1,awning:1,tank:1};
  for(const k in inst){const L=inst[k],im=new THREE.InstancedMesh(PROTO[k],IMAT[k],L.length);im.name='Stage1:'+k;
    L.forEach(([p,yaw,sx,sy,sz,col],i)=>{O.position.copy(p);O.rotation.set(0,yaw,0);O.scale.set(sx,sy,sz);O.updateMatrix();im.setMatrixAt(i,O.matrix);if(k==='awning')im.setColorAt(i,col||new THREE.Color(.5,.1,.1));});
    im.castShadow=!!SHADOW[k];im.receiveShadow=true;im.computeBoundingSphere();group.add(im);}
  for(const [m,gs] of merged){const g=mergeGeometries(gs,false);if(!g){console.warn('ступень 1: не склеилось',m);continue;}const me=new THREE.Mesh(g,m);me.castShadow=m!==signMat&&m!==MAT.wire;me.receiveShadow=true;me.name='Stage1:merged';group.add(me);}

  const api={group,stats,mats:MAT,signMat,signs,on:true,setOn(v){group.visible=v;this.on=v;for(const [r,orig] of rects){if(v){r[0]=orig[0];r[1]=orig[1];r[2]=orig[2];r[3]=orig[3];}else{r[0]=r[1]=1e9;r[2]=r[3]=1e9;}}}};
  return api;}
