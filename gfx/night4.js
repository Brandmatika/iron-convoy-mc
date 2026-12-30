/* ===== Ступень 4 · ночь: окна, вывески, узкий блум =====
   Всё светится материалом ярче единицы, блум берёт только источники: порог по яркости,
   малый радиус — без ореолов вокруг ламп. Настоящих ламп здесь НЕ добавляется, наоборот:
   дальние две из шести выключены (0.44) — каждая лампа считается в каждой точке экрана. */
export function buildNight4(ctx){
  const {composer,points,signMats,lens,signals,night,lampK,winK}=ctx;
  let on=false,t=0,bloom=null;const base=new Map(),keep=(m,k)=>{if(!base.has(m))base.set(m,m.color.clone());m.color.copy(base.get(m)).multiplyScalar(k);};
  return {get on(){return on;},
    setOn(v){if(v===on)return;on=v;t=0;
      points.forEach((L,i)=>{if(i>3){L.visible=!v;L.lamp=null;L.intensity=0;}});
      const P=composer()?.passes?.[1];if(P&&P.strength!==undefined){bloom??=[P.strength,P.radius];[P.strength,P.radius]=v?[.11,.10]:bloom;}
      if(!v){for(const [m,c] of base)m.color.copy(c);night?.value.set(1,0,1);}},
    tick(dt){if(!on)return;t-=dt;if(t>0)return;t=.4;const k=lampK(),w=winK();
      for(const m of signMats())keep(m,1+1.15*k);keep(lens,1+.35*k);for(const m of signals)keep(m,1+.6*k);
      night?.value.set(1+.6*w,.13*w,1+.45*w);}};}
