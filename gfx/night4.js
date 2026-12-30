/* ===== Ступень 4 · ночь: окна, неон, фонари с тенями, узкий блум =====
   Источники светятся материалом ярче единицы, блум берёт только их: порог по яркости,
   малый радиус — без ореолов вокруг ламп. Два ближайших фонаря и фара героя светят
   по-настоящему, через SpotLight с тенями. Неон ближайших вывесок красит стены и асфальт.
   Ничего не мигает: лампы разгораются и гаснут плавно. */
export function buildNight4(ctx){
  const {THREE,scene,camera,composer,lamps,points,head,signMats,signs,heads,pools,lens,signals,night,lampK,winK,busy}=ctx;
  const spots=[0,1].map(()=>{const L=new THREE.SpotLight(0xffbe7a,0,24,1.08,.75,1.25);L.castShadow=true;L.shadow.mapSize.set(1024,1024);L.shadow.camera.near=.4;L.shadow.camera.far=24;L.shadow.bias=-.0012;L.shadow.normalBias=.035;L.shadow.radius=2.2;L.shadow.autoUpdate=false;L.visible=false;scene.add(L,L.target);return L;});
  const neon=[0,1].map(()=>{const L=new THREE.PointLight(0xffffff,0,17,1.5);L.visible=false;scene.add(L);return L;});
  const lin=c=>new THREE.Color(c).convertSRGBToLinear();for(const s of signs)s.c=lin(s.col);
  let on=false,t=0,frame=0;const base=new Map(),keep=(m,k)=>{if(!base.has(m))base.set(m,m.color.clone());m.color.copy(base.get(m)).multiplyScalar(k);};
  const headBase={cast:head.castShadow};let bloom=null;
  const near=(list,n,max,ok)=>{const c=camera.position,a=[];for(const p of list){if(ok&&!ok(p))continue;const d=(p.x-c.x)**2+(p.z-c.z)**2;if(d<max*max)a.push([d,p]);}a.sort((x,y)=>x[0]-y[0]);return a.slice(0,n).map(x=>x[1]);};
  /* источник меняет хозяина, только погаснув: без скачков света */
  const serve=(L,wants,set,power,dt)=>{if(L.own&&!wants.includes(L.own))L.leave=1;if(!L.own||L.leave&&L.intensity<.4){L.leave=0;L.own=null;const all=L===spots[0]||L===spots[1]?spots:neon;L.own=wants.find(w=>!all.some(o=>o.own===w))||null;if(L.own)set(L,L.own);}
    const to=L.own&&!L.leave?power:0;L.intensity+=(to-L.intensity)*Math.min(1,dt*3.5);};
  let wl=[],wn=[];
  return {spots,neon,get on(){return on;},
    setOn(v){if(v===on)return;on=v;for(const L of [...spots,...neon]){L.visible=v;L.intensity=0;L.own=null;L.shadow&&(L.shadow.needsUpdate=true);}
      head.castShadow=v||headBase.cast;head.shadow.autoUpdate=!v;if(v){head.shadow.mapSize.set(1024,1024);head.shadow.camera.near=1.3;head.shadow.camera.far=60;head.shadow.bias=-.0015;head.shadow.normalBias=.03;head.shadow.radius=1.6;}
      const P=composer()?.passes?.[1];if(P&&P.strength!==undefined){bloom??=[P.strength,P.radius];[P.strength,P.radius]=v?[.11,.10]:bloom;}
      if(!v){for(const [m,c] of base)m.color.copy(c);if(night)night.value.set(1,0,1);for(const L of points)L.fill=1;}t=0;},
    tick(dt){if(!on)return;const k=lampK(),w=winK();t-=dt;
      if(t<=0){t=.4;wl=k>.03?near(lamps(),2,60,p=>p.t<0):[];wn=near(signs,2,38);
        for(const m of signMats())keep(m,1+1.15*k);keep(lens,1+.35*k);for(const m of signals)keep(m,1+.6*k);
        if(night)night.value.set(1+.6*w,.13*w,1+.45*w);}
      // дневной цикл сам красит лампы и пятна света: здесь только добавка к текущему
      for(const m of pools)m.opacity=Math.min(m.opacity,.045*k+.005);
      for(const L of spots)serve(L,wl,(L,p)=>{const y=(p.y||7.3)-.25;L.position.set(p.x,y,p.z);L.target.position.set(p.x+.01,y-6,p.z);L.target.updateMatrixWorld();},360*k,dt);
      for(const L of neon)serve(L,wn,(L,p)=>{L.position.set(p.x,p.y-.3,p.z);L.color.copy(p.c);},26*(.12+.88*k),dt);
      // тени — только в кадрах без зеркала: фара каждый раз, фонари по очереди; днём не считаются
      if(busy?.())return;if(head.intensity>1)head.shadow.needsUpdate=true;
      const L=spots[frame++&1];if(L.intensity>.02)L.shadow.needsUpdate=true;}};}
