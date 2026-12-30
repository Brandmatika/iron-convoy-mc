/* ===== Движение машин (0.50) =====
   Модель разумного водителя (IDM): каждый держит свою скорость, 2 м до бампера и 1,2 с до переднего.
   Модуль без THREE и без сцены, поэтому проверяется отдельно: tools/traffic-050-test.mjs */
export const IDM={s0:2,T:1.2,a:1.6,b:2.4};
const cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function idm(v,v0,gap,dv,T=IDM.T,s0=IDM.s0){
  const free=v<=v0?1-(v/Math.max(.1,v0))**4:Math.max(-1.6,-(v-v0)*1.2);
  if(gap===Infinity)return IDM.a*free;
  const want=s0+Math.max(0,v*T+v*dv/(2*Math.sqrt(IDM.a*IDM.b)));
  return cl(IDM.a*(free-(want/Math.max(.15,gap))**2),-9,IDM.a);}

/* --- город: полоса, поворот дугой, очередь на перекрёстке --- */
const LANE=3.8,STOP=-9.2,AHEAD=42;
export function makeCity({RC,DIRS,edgeOK,rnd=Math.random}){
  const N=DIRS.map(([a,b])=>[-b,a]),locks=new Map();
  const node=t=>[RC[t.tn[0]],RC[t.tn[1]]];
  const options=(tn,dir)=>{const o=[];for(let d=0;d<4;d++){if(d===(dir+2)%4)continue;const a=tn[0]+DIRS[d][0],b=tn[1]+DIRS[d][1];if(a<0||a>7||b<0||b>7||!edgeOK(tn[0],tn[1],a,b))continue;o.push(d);}return o.length?o:[(dir+2)%4];};
  const choose=(t,not=-1)=>{let o=options(t.tn,t.dir);if(o.length>1&&not>=0)o=o.filter(d=>d!==not);t.nd=o.includes(t.dir)&&rnd()<.55?t.dir:o[Math.floor(rnd()*o.length)];t.pc=null;};
  /* кусок пути через узел: прямая, дуга, прямая. s=0 в начале дуги, along — вдоль въезда от центра узла */
  function piece(t){if(t.pc&&t.pc.k===t.tn[0]*1000+t.tn[1]*100+t.dir*10+t.nd)return t.pc;
    const d=DIRS[t.dir],n=N[t.dir],e=DIRS[t.nd],m=N[t.nd],[x,z]=node(t),k=t.tn[0]*1000+t.tn[1]*100+t.dir*10+t.nd,p={k,d,n,e,m,R:0,La:0};
    if(t.nd===t.dir){p.a0=9;p.x0=x+n[0]*LANE+d[0]*9;p.z0=z+n[1]*LANE+d[1]*9;p.x1=p.x0;p.z1=p.z0;}
    else if(t.nd===(t.dir+2)%4){p.R=LANE;p.turn=-1;p.a0=0;p.La=Math.PI*LANE;p.x0=x+n[0]*LANE;p.z0=z+n[1]*LANE;p.x1=x-n[0]*LANE;p.z1=z-n[1]*LANE;p.cx=x;p.cz=z;}
    else{const near=e[0]===n[0]&&e[1]===n[1];p.turn=near?1:-1;p.R=near?6.2:8.6;p.La=p.R*Math.PI/2;
      const cx=x+LANE*(n[0]+m[0]),cz=z+LANE*(n[1]+m[1]);p.a0=(cx-x)*d[0]+(cz-z)*d[1]-p.R;
      p.x0=cx-d[0]*p.R;p.z0=cz-d[1]*p.R;p.x1=cx+e[0]*p.R;p.z1=cz+e[1]*p.R;p.cx=p.x0+n[0]*p.turn*p.R;p.cz=p.z0+n[1]*p.turn*p.R;}
    return t.pc=p;}
  function at(p,s,off,o){let hx,hz,nx,nz;
    if(s<=0){o.x=p.x0+p.d[0]*s;o.z=p.z0+p.d[1]*s;[hx,hz]=p.d;[nx,nz]=p.n;}
    else if(s<p.La){const a=s/p.R,c=Math.cos(a),q=Math.sin(a);nx=p.n[0]*c-p.turn*p.d[0]*q;nz=p.n[1]*c-p.turn*p.d[1]*q;hx=p.d[0]*c+p.turn*p.n[0]*q;hz=p.d[1]*c+p.turn*p.n[1]*q;o.x=p.cx-nx*p.turn*p.R;o.z=p.cz-nz*p.turn*p.R;}
    else{o.x=p.x1+p.e[0]*(s-p.La);o.z=p.z1+p.e[1]*(s-p.La);[hx,hz]=p.e;[nx,nz]=p.m;}
    o.x+=nx*off;o.z+=nz*off;o.hx=hx;o.hz=hz;return o;}
  const best={s:0,lat:0,hx:0,hz:0};
  /* ближайшая точка пути: s, поперечный сдвиг вправо и направление пути */
  function project(p,x,z){let bd=1e9;const put=(s,lat,d,hx,hz)=>{if(d<bd){bd=d;best.s=s;best.lat=lat<0?-Math.abs(d):Math.abs(d);best.hx=hx;best.hz=hz;}};
    let dx=x-p.x0,dz=z-p.z0,s=dx*p.d[0]+dz*p.d[1],l=dx*p.n[0]+dz*p.n[1];put(Math.min(0,s),l,Math.hypot(l,Math.max(0,s)),p.d[0],p.d[1]);
    dx=x-p.x1;dz=z-p.z1;s=dx*p.e[0]+dz*p.e[1];l=dx*p.m[0]+dz*p.m[1];put(p.La+Math.max(0,s),l,Math.hypot(l,Math.min(0,s))-1e-6,p.e[0],p.e[1]);
    if(p.La){const ux=x-p.cx,uz=z-p.cz,r=Math.hypot(ux,uz)||.01,ox=-p.n[0]*p.turn,oz=-p.n[1]*p.turn,a=Math.atan2(ux*p.d[0]+uz*p.d[1],ux*ox+uz*oz);
      if(a>0&&a*p.R<p.La){const c=Math.cos(a),q=Math.sin(a);put(a*p.R,(p.R-r)*p.turn,Math.abs(p.R-r),p.d[0]*c+p.turn*p.n[0]*q,p.d[1]*c+p.turn*p.n[1]*q);}}
    return best;}
  const lockOf=t=>{const k=t.tn[0]*10+t.tn[1];let L=locks.get(k);if(!L)locks.set(k,L=[]);return L;};
  const kind=(d,n)=>n===d?0:n===(d+2)%4?3:N[d][0]===DIRS[n][0]&&N[d][1]===DIRS[n][1]?1:2;
  function conflict(a,b){if(a.dir===b.dir)return false;if(a.dir===(b.dir+2)%4)return !(kind(a.dir,a.nd)<2&&kind(b.dir,b.nd)<2);return true;}
  const drop=t=>{for(const L of locks.values()){const i=L.indexOf(t);if(i>=0)L.splice(i,1);}t.pass=false;t.askT=0;};
  const Q={},SIDE=[.6,-.6,1.2,-1.2,1.8,-1.8,2.3,-2.4,-2.9,-3.4,-4,-4.6,-5.2,-5.8];
  /* obs: {x,z,h,v,L,W,ai} — всё, что стоит и едет рядом. Возвращает скорость и поворот на этот шаг. */
  function step(t,dt,obs,wet=0){
    // упёрся в то, чего не видит (столб, край карты): сдаёт назад и едет по другой улице
    if(t.blockedAt&&Math.abs(t.speed)<.01){t.hitT=(t.hitT||0)+dt;if(t.hitT>1.5){t.hitT=0;t.backT=1.4;t.detour=null;t.hits=(t.hits||0)+1;}}else t.hitT=Math.max(0,(t.hitT||0)-dt*.2);
    if(t.nd==null)choose(t);let p=piece(t),q=project(p,t.x,t.z),s=q.s;
    if(s>p.La+(p.La?1.5:0)&&s>0){drop(t);t.tn=[t.tn[0]+DIRS[t.nd][0],t.tn[1]+DIRS[t.nd][1]];t.dir=t.nd;choose(t);t.detour=null;p=piece(t);q=project(p,t.x,t.z);s=q.s;}
    const me=q.lat,L=t.L,W=t.W,along=p.a0+s,v=Math.max(0,t.speed),off=t.off||0,toStop=STOP-L-along;
    let gap=Infinity,lead=null,dv=0,exit=true,cross=false,onc=1e9,rear=1e9,keep=false;const det=t.detour;
    const see=Math.max(16,Math.min(AHEAD,v*3+14));
    for(const o of obs){if(o===t)continue;const dx=o.x-t.x,dz=o.z-t.z;if(Math.abs(dx)>58||Math.abs(dz)>58)continue;
      // чужих байков на перекрёстке ждём заранее: смотрим, где они будут через секунду
      const n=o.ai||o.v<3?1:3;
      for(let j=0;j<n;j++){const f=j*.6,ox=o.x+Math.sin(o.h)*o.v*f,oz=o.z+Math.cos(o.h)*o.v*f;q=project(p,ox,oz);
        const c=Math.abs(Math.sin(o.h)*q.hx+Math.cos(o.h)*q.hz),sn=Math.sqrt(Math.max(0,1-c*c)),el=o.L*c+o.W*sn,ew=o.L*sn+o.W*c,ds=q.s-s,vo=o.v*(Math.sin(o.h)*q.hx+Math.cos(o.h)*q.hz);
        if(j&&c>.7)break;
        if(!j&&vo<-.5&&ds>0&&Math.abs(q.lat+7.6)<3)onc=Math.min(onc,ds);
        if(!j&&ds<=0&&Math.abs(q.lat-me)<ew+W+.2)rear=Math.min(rear,-ds-el-L);
        if(det&&!j&&!o.ai&&Math.abs(o.v)<.6&&ds>-(el+L+1.4)&&ds<34&&Math.abs(q.lat)<ew+W+.5)keep=true;
        if(ds<=0||ds>see+el)continue;
        if(Math.min(Math.abs(q.lat-me),Math.abs(q.lat-off))>ew+W+(det?.22:.32))continue;
        const g=ds-el-L;
        if(!j&&s<=0&&q.s>=0&&vo<1.5&&q.s-el<p.La+2*L+4&&q.s+el>0)exit=false;
        if(g<gap){gap=g;dv=v-Math.max(j?0:-6,j?0:vo);lead=o;}}
      if(!o.ai&&s<=0&&along>-34){const [nx,nz]=node(t),ax=o.x-nx,az=o.z-nz;for(const f of [0,.7,1.4]){const X=ax+Math.sin(o.h)*o.v*f,Z=az+Math.cos(o.h)*o.v*f;if(Math.abs(X)<8.5&&Math.abs(Z)<8.5&&Math.abs(Math.sin(o.h)*p.d[0]+Math.cos(o.h)*p.d[1])<.75&&o.v>1){cross=true;break;}}}}
    // перекрёсток: въезжает тот, чей путь ни с кем не пересекается и кому есть куда выехать
    if(along+L<STOP+1.2&&!t.pass){
      if(gap<toStop){const A=lockOf(t),i=A.indexOf(t);if(i>=0)A.splice(i,1);t.askT=0;}
      else if(toStop<24){t.askT=(t.askT||0)+dt;const A=lockOf(t);
        const first=!A.some(o=>o!==t&&conflict(o,t)&&(o.pass||o.askT>t.askT+.001||o.askT===t.askT&&o.id<t.id));
        if(!A.includes(t))A.push(t);
        if(first&&exit&&!(cross&&t.askT<14)&&(toStop<v*v/3+6))t.pass=true;
        else if(toStop<4&&!exit&&t.askT>6){choose(t,t.nd);t.askT=0;p=piece(t);}
        else if(first&&!exit)t.askT=Math.max(0,t.askT-dt*1.5);}
      if(!t.pass){const g=Math.max(.05,toStop+IDM.s0-.4);if(g<gap){gap=g;dv=v;lead=null;}}}
    t.heldT=t.pass&&v<.3?(t.heldT||0)+dt:0;if(t.heldT>12&&along+L<STOP+1.2){drop(t);t.heldT=0;}
    // стоячее препятствие на полосе (байк, авария, брошенная машина): объезд, если встречная свободна
    const stat=lead&&!lead.ai&&Math.abs(lead.v)<.4&&gap<30;t.waitT=stat?(t.waitT||0)+dt:Math.max(0,(t.waitT||0)-dt);
    if(stat&&!det&&t.waitT>.8&&!(t.backT>0)){
      // самый малый сдвиг, при котором всё стоячее впереди остаётся сбоку
      for(const to of SIDE){if(to<-3.4&&onc<46||gap<Math.abs(to-me)*1.75)continue;let ok=true;
        for(const b of obs){if(b===t)continue;const r=project(p,b.x,b.z),ds=r.s-s;if(ds<-L||ds>gap+16||b.ai&&Math.abs(b.v)>1)continue;
          const c=Math.abs(Math.sin(b.h)*r.hx+Math.cos(b.h)*r.hz),ew=b.L*Math.sqrt(Math.max(0,1-c*c))+b.W*c;if(Math.abs(r.lat-to)<ew+W+.5){ok=false;break;}}
        if(ok){t.detour={to,t:0};break;}}}
    if(t.detour&&(det&&!keep||(t.detour.t+=dt)>16))t.detour=null;
    const to=t.detour?t.detour.to:0;t.off=off+cl(to-off,-1,1)*(t.detour?6:2)*Math.min(1,.4+v*.3)*dt;
    // у стоячего препятствия оставляем место, чтобы вывернуть; если встали вплотную, сдаём назад
    const room=stat&&!t.detour?5.4:0;
    let top=t.max*(1-.15*wet);const yield8=t.detour&&lead&&!lead.ai?.5:IDM.s0+room;const vt=p.R?Math.min(top,Math.sqrt((4.2-wet)*p.R)):top;
    if(p.R&&s>-40)top=Math.min(top,Math.sqrt(vt*vt+3.4*Math.max(0,-s)));if(t.detour)top=Math.min(top,6);
    let acc=idm(v,top,gap,dv,yield8<1?.3:IDM.T+.4*wet,yield8);if(v>top)acc=Math.min(acc,cl((top-v)/.35,-4,0));
    let nv=Math.max(0,v+acc*dt);if(gap<.3)nv=0;t.needBack=stat&&v<.5&&t.waitT>3&&(t.detour?gap<.75:gap<5.2)||!!(lead&&lead.ai&&lead.needBack&&gap<4&&v<.3);const back=t.needBack&&rear>2.2;t.backT=back?.8:Math.max(0,(t.backT||0)-dt);if(t.backT>0&&rear>1.6)nv=-1.2;
    const La=cl(2.6+nv*.42,t.detour?2.8:3,8.5);at(p,s+La,t.off,Q);const al=wrap(Math.atan2(Q.x-t.x,Q.z-t.z)-t.h);
    t.steerW=cl(2*Math.sin(al)/La,-.27,.27);if(Math.abs(al)>1.57)t.steerW=Math.sign(al)*.27;
    t.speed=nv;const k=kind(t.dir,t.nd);
    t.blink=t.detour&&Math.abs(t.off-to)>.4?(to>off?1:-1):k&&along>-34&&s<p.La?(k===1?1:-1):0;
    t.stuck=nv<.3?(t.stuck||0)+dt:0;
    return t.h+t.steerW*nv*(nv<0?.6:1)*dt;}
  return {step,drop,choose,locks,piece,project};}

/* --- трасса: те же правила вдоль трассы и редкие перестроения --- */
export function raceGapAhead(t,lane,cars){let g=Infinity,dv=0;for(const o of cars){if(o===t)continue;const al=(o.s-t.s)*t.dir;if(al<=0||al>120||Math.abs(o.lane-lane)>o.W+t.W+.25)continue;const f=al-o.L-t.L;if(f<g){g=f;dv=t.speed-o.v*(o.dir===t.dir?1:-1);}}return {g,dv};}
export function raceDecide(t,dt,lanes,cars,rnd=Math.random){
  if(t.change){const c=t.change;c.t+=dt;t.blink=c.side;if(c.t<1){
      // пока мигает, место могли занять: тогда остаёмся
      if(!laneClear(t,c.to,cars)){t.change=null;t.blink=0;t.lcT=3;}}
    else if(c.k>=1){t.change=null;t.blink=0;t.lcT=8+rnd()*10;}return;}
  t.blink=0;if(lanes.length<2)return;t.lcT=(t.lcT??2+rnd()*8)-dt;if(t.lcT>0)return;t.lcT=1.2;
  const here=raceGapAhead(t,t.lane,cars),aHere=idm(t.speed,t.max,here.g,here.dv);let bestL=null,bestA=aHere+.35;
  for(const l of lanes){if(Math.abs(l-t.lane)<1||Math.abs(l-t.lane)>5)continue;if(!laneClear(t,l,cars))continue;const h=raceGapAhead(t,l,cars),a=idm(t.speed,t.max,h.g,h.dv)+(Math.abs(l)>Math.abs(t.lane)?.12:-.05);if(a>bestA){bestA=a;bestL=l;}}
  if(bestL!=null)t.change={from:t.lane,to:bestL,t:0,k:0,side:(bestL-t.lane)*t.dir>0?1:-1};}
export function laneClear(t,l,cars){for(const o of cars){if(o===t||Math.abs((o.change?o.change.to:o.lane)-l)>o.W+t.W+.2&&Math.abs(o.lane-l)>o.W+t.W+.2)continue;const al=(o.s-t.s)*t.dir,vo=o.v*(o.dir===t.dir?1:-1),f=Math.abs(al)-o.L-t.L;
    if(al>=0){if(f<3+t.speed*.6+Math.max(0,t.speed-vo)*2)return false;}
    else if(f<3+vo*.5+Math.max(0,vo-t.speed)*3.2)return false;}return true;}
export function raceLaneAt(t,dt){const c=t.change;if(!c||c.t<1)return t.lane;c.k=Math.min(1,c.k+dt/3);const k=c.k*c.k*(3-2*c.k);return c.from+(c.to-c.from)*k;}

/* --- проезд впритирку: уважение за малый зазор на скорости --- */
export function makePass(){const P={n:0,t:0,open:new Map(),last:0};
  P.reset=()=>{P.n=0;P.open.clear();};
  P.step=(b,v,cars,dt)=>{P.t-=dt;if(P.t<=0)P.n=0;let out=null;
    for(const c of cars){const s=Math.sin(c.h),q=Math.cos(c.h),dx=b.x-c.x,dz=b.z-c.z,al=dx*s+dz*q,la=dx*q-dz*s,g=Math.abs(la)-c.W-.42,rel=Math.abs(v-c.v*(Math.sin(b.h)*s+Math.cos(b.h)*q)),side=Math.abs(Math.sin(b.h)*q-Math.cos(b.h)*s)<.5;
      let o=P.open.get(c);
      if(Math.abs(al)<c.L+.9&&side&&g>0&&g<1.4&&v>12&&rel>5){if(!o)P.open.set(c,o={g});o.g=Math.min(o.g,g);}
      else if(o){P.open.delete(c);if(v>9&&Math.abs(al)>=c.L+.9&&g>0){P.n++;P.t=9;const pts=Math.round((4+16*(1-o.g/1.4))*Math.min(3,1+.25*(P.n-1)));out={pts,gap:o.g,n:P.n};P.last=pts;}}}
    return out;};
  return P;}
