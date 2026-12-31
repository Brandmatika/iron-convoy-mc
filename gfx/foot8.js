/* ===== Ступень 8А · герой пешком =====
   Поза считается сама, без AnimationMixer: клипы смешиваются по фазе шага, стопа на опоре стоит на месте,
   ноги бегут по движению, верх целится. Клипы: m/anim3.js, шаг и бег из m/anim2.js, стойка из m/people.js.
   Пространство расчёта: корень героя, вперёд +z, влево +x, метры. Двигает героя index.html, здесь только поза. */
const cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ss=(v,a,b)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const inv=a=>[-a[0],-a[1],-a[2],a[3]],nrm=q=>{const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return [q[0]/l,q[1]/l,q[2]/l,q[3]/l];};
const mix=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-t:t,u=1-t;return nrm([a[0]*u+b[0]*s,a[1]*u+b[1]*s,a[2]*u+b[2]*s,a[3]*u+b[3]*s]);};
const rot=(q,v)=>{const [x,y,z,w]=q,a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a];};
const ax=(x,y,z,a)=>{const s=Math.sin(a/2);return [x*s,y*s,z*s,Math.cos(a/2)];},Y=a=>ax(0,1,0,a);
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),uni=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const from=(a,b)=>{const d=dot(a,b);if(d<-.99999)return ax(1,0,0,Math.PI);const c=cross(a,b);return nrm([c[0],c[1],c[2],1+d]);};
const face=d=>mul(Y(Math.atan2(d[0],d[2])),ax(1,0,0,-Math.asin(cl(d[1],-1,1)))); // поворот, у которого +z смотрит по d
/* фаза середины опоры левой ноги и доля опоры в цикле, измерены по клипам */
const GAIT={walk:{c:'Walk_Loop',mid:13/40,duty:.50,e:.5,lo:.5,hi:1.35},jog:{c:'Jog_Fwd_Loop',mid:3/28,duty:.17,e:1.2,s:.78,lo:.42,hi:1.15},
  sprint:{c:'Sprint_Loop',mid:2.5/20,duty:.17,e:.85,s:.86,lo:.6,hi:1.2},crouch:{c:'Crouch_Fwd_Loop',mid:18.5/60,duty:.60,e:.3,lo:.6,hi:1.3}};
const TW={spine_01:.35,spine_02:.7,spine_03:1,neck_01:1,Head:1};
export function makeFoot8({THREE,ANIM3,clips,ch,ground}){
  const need=['Walk_Loop','Jog_Fwd_Loop','Idle_Loop'];if(!ANIM3||need.some(k=>!clips[k]))return null;
  const names=ANIM3.bones,NB=names.length,ID=Object.fromEntries(names.map((n,i)=>[n,i])),bone=names.map(n=>ch.B[n]||ch.root.getObjectByName(n));if(bone.some(b=>!b))return null;
  const par=bone.map(b=>bone.indexOf(b.parent)),basePos=new Map((ch.base||[]).map(([o,,p])=>[o,p])),OF=bone.map(b=>{const p=basePos.get(b)||b.position;return [p.x,p.y,p.z];}),RS=names.map(n=>ANIM3.rest[n]);
  const leg=O=>len(O[ID.calf_l])+len(O[ID.foot_l]),R=leg(OF)/leg(RS),PV=ID.pelvis,SIDE=['l','r'];
  const upper=new Set(names.map((n,i)=>/spine|neck|Head|clavicle|arm|hand|index|middle|ring|pinky|thumb/.test(n)?i:-1).filter(i=>i>=0)),isArm=names.map(n=>/clavicle|arm_|hand_|index|middle|ring|pinky|thumb/.test(n)),leftArm=names.map((n,i)=>isArm[i]&&/_l$/.test(n));
  const pose=()=>({q:Array.from({length:NB},()=>[0,0,0,1]),p:[0,0,0]});
  /* --- клипы в общий вид: 30 кадров в секунду, повороты и таз --- */
  const C={},raw=Uint8Array.from(atob(ANIM3.b64),c=>c.charCodeAt(0)).buffer;
  for(const [k,[n,dur,off]] of Object.entries(ANIM3.clips)){const a=new Int16Array(raw,off,n*(NB*4+3)),f=Array.from({length:n},pose);
    for(let b=0;b<NB;b++)for(let i=0;i<n;i++){const o=(b*n+i)*4;f[i].q[b]=nrm([a[o],a[o+1],a[o+2],a[o+3]]);}
    for(let i=0;i<n;i++){const o=NB*n*4+i*3;f[i].p=[a[o]/1e4,a[o+1]/1e4,a[o+2]/1e4];}C[k]={n,dur,f};}
  for(const k of ['Walk_Loop','Jog_Fwd_Loop','Idle_Loop','Hit_Chest']){const a=clips[k];if(!a||C[k])continue;const n=Math.round(a.duration*30)+1,f=Array.from({length:n},pose);
    for(let b=0;b<NB;b++){const q0=bone[b].quaternion;for(const x of f)x.q[b]=[q0.x,q0.y,q0.z,q0.w];}
    for(const t of a.tracks){const [nm,pr]=t.name.split('.'),b=ID[nm];if(b==null||pr==='scale'||pr==='position'&&b!==PV)continue;const s=pr==='position'?3:4,T=t.times,V=t.values;
      for(let i=0,j=0;i<n;i++){const x=i/(n-1)*a.duration;while(j<T.length-2&&T[j+1]<x)j++;const u=T.length>1?cl((x-T[j])/(T[j+1]-T[j]),0,1):0,A=Array.from(V.slice(j*s,j*s+s)),B=T.length>1?Array.from(V.slice(j*s+s,j*s+2*s)):A;
        if(s===4)f[i].q[b]=mix(A,B,u);else f[i].p=lerp(A,B,u);}}
    C[k]={n,dur:a.duration,f};}
  /* прямая кинематика: O — смещения костей. G — повороты, X — точки в пространстве корня */
  function fk(L,p,O,G=[],X=[]){for(let b=0;b<NB;b++){const a=par[b],o=b===PV?p:O[b];if(a<0){G[b]=L[b];X[b]=o;}else{G[b]=mul(G[a],L[b]);X[b]=add(X[a],rot(G[a],o));}}return {G,X};}
  /* след стоп: щиколотка, носок и поворот стопы по исходному скелету, высота как в клипе */
  const isFoot=/Loop|Jump|Punch/;for(const [k,c] of Object.entries(C)){if(!isFoot.test(k)||/Pistol/.test(k))continue;
    c.t=c.f.map(x=>{const {G,X}=fk(x.q,x.p,RS);return SIDE.map(s=>{const a=X[ID['foot_'+s]],b=X[ID['ball_'+s]],w=OF[ID['thigh_'+s]][0]-RS[ID['thigh_'+s]][0];return {b:[b[0]*R+w,b[1],b[2]*R],r:sub(a,b),q:G[ID['foot_'+s]]};});});
    for(const x of c.f){x.p=[x.p[0]*R,x.p[1]*R,x.p[2]*R];}}
  for(const g of Object.values(GAIT)){const c=C[g.c],m=g.mid*(c.n-1),z=(f)=>{const i=((f%(c.n-1))+c.n-1)%(c.n-1),a=Math.floor(i);return c.t[a][0].b[2]+(c.t[a+1][0].b[2]-c.t[a][0].b[2])*(i-a);},h=Math.min(3,g.duty*(c.n-1)*.35);
    g.v=(z(m-h)-z(m+h))/(2*h)*30;g.stride=g.v*c.dur;}
  function at(k,u,loop=true){const c=C[k],m=c.n-1;let x=loop?((u%1)+1)%1*m:cl(u,0,1)*m;const i=Math.min(Math.floor(x),Math.max(0,m-1)),j=Math.min(i+1,m),t=x-i,A=c.f[i],B=c.f[j];
    const r={q:new Array(NB),p:lerp(A.p,B.p,t)};for(let b=0;b<NB;b++)r.q[b]=mix(A.q[b],B.q[b],t);
    if(c.t)r.t=[0,1].map(s=>{const a=c.t[i][s],b=c.t[j][s];return {b:lerp(a.b,b.b,t),r:lerp(a.r,b.r,t),q:mix(a.q,b.q,t)};});return r;}
  const blend=(A,B,w)=>{if(w<=0)return A;if(w>=1)return B;return {q:A.q.map((q,b)=>mix(q,B.q[b],w)),p:lerp(A.p,B.p,w),t:A.t&&B.t?A.t.map((a,s)=>({b:lerp(a.b,B.t[s].b,w),r:lerp(a.r,B.t[s].r,w),q:mix(a.q,B.t[s].q,w)})):A.t||B.t};};
  /* хват: кисть относительно ствола и вторая рука относительно первой, из прямого прицела */
  const N0=C.Pistol_Aim_Neutral.f[0],NF=fk(N0.q,N0.p,OF),HR=ID.hand_r,HL=ID.hand_l,mid=X=>lerp(X[ID.upperarm_l],X[ID.upperarm_r],.5),NC=mid(NF.X);
  const gp=['index_01_r','pinky_01_r','middle_02_r','index_02_r'].reduce((s,n)=>add(s,NF.X[ID[n]],.25),[0,0,0]),GR={hand:NF.G[HR],lhand:NF.G[HL],grip:rot(inv(NF.G[HR]),sub(gp,NF.X[HR])),r:sub(NF.X[HR],NC),l:sub(NF.X[HL],NC),er:sub(NF.X[ID.lowerarm_r],NC),el:sub(NF.X[ID.lowerarm_l],NC)};
  const AG={};for(const k of ['Up','Neutral','Down']){const x=C['Pistol_Aim_'+k].f[0];AG[k]=fk(x.q,x.p,OF).G;}
  const cg=new Map(),clipG=(k,x)=>fk(x.q,x.p,OF).G;
  const F={live:false,phase:.3,yaw:0,body:0,back:false,crouch:0,m:0,aimW:0,rec:9,air:0,landT:9,landV:0,act:null,hitT:9,gap:0,feet:[{off:[0,0,0]},{off:[0,0,0]}],lean:[0,0],vx:0,vz:0,visY:0,fade:1,src:null,saved:null,out:null,turn:false,idleT:0,muzzle:null,gun:null,lh:null,GAIT,clips:C,ID};
  const grab=()=>({q:bone.map(b=>[b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w]),p:[bone[PV].position.x,bone[PV].position.y,bone[PV].position.z]});
  const put=o=>{for(let b=0;b<NB;b++)bone[b].quaternion.set(...o.q[b]);bone[PV].position.set(...o.p);};
  /* микшер помнит свои прошлые значения и не перепишет кость, если клип стоит: возвращаем их ему перед шагом */
  F.restore=()=>{if(F.saved){put(F.saved);F.saved=null;}};
  F.enter=(yaw,y)=>{F.live=true;F.src=grab();F.fade=0;F.yaw=F.body=yaw;F.visY=y;F.vx=F.vz=F.m=F.air=0;F.landT=F.rec=F.hitT=9;F.act=null;F.back=F.turn=false;F.crouch=0;F.aimW=0;F.lean=[0,0];for(const f of F.feet){f.on=false;f.a=null;f.st=null;f.off=[0,0,0];f.g=null;}};
  F.leave=()=>{if(!F.live)return;F.live=false;F.src=F.out;F.fade=0;F.act=null;};
  /* после ухода из пешего режима: четверть секунды перетекаем в позу следующей анимации */
  F.tail=dt=>{if(F.live||!F.src||F.fade>=1)return;F.fade=Math.min(1,F.fade+dt/.22);if(F.fade>=1){F.src=null;return;}F.saved=grab();const e=ss(F.fade,0,1);put({q:F.saved.q.map((q,b)=>mix(F.src.q[b],q,e)),p:lerp(F.src.p,F.saved.p,e)});};
  F.shot=()=>{F.rec=0;};F.hit=(head=true,side=0)=>{F.hitT=0;F.hitK=head||!C.Hit_Chest?'Hit_Head':'Hit_Chest';F.hitS=side;};
  F.start=(k,o)=>{F.act={k,t:o.from||0,rate:1,end:C[k].dur,fin:.08,fout:.16,...o};};
  F.stopAct=()=>{if(F.act&&F.act.end>F.act.t+F.act.fout)F.act.end=F.act.t+F.act.fout;};
  /* S: {x,y,z,scale,dt-скорость vx,vz по факту,moveYaw,moving,crouch,air,vert,aimW,aiming,aimYaw,target} */
  F.step=(dt,S)=>{
    const v=Math.hypot(S.vx,S.vz),k=S.scale||1;
    // --- куда смотрит корпус и куда идут ноги
    const aiming=S.aiming||S.aimW>.02,want=aiming?S.aimYaw:S.faceYaw;F.body=wrap(F.body+cl(wrap(want-F.body),-dt*(aiming?9:14),dt*(aiming?9:14)));F.gap=aiming?Math.abs(wrap(want-F.body)):0;
    const go=v>.25,mv=go?Math.atan2(S.vx,S.vz):F.mv??F.body;F.mv=mv;const dl=wrap(mv-F.body);
    if(!aiming||!go)F.back=false;else if(Math.abs(dl)>1.95)F.back=true;else if(Math.abs(dl)<1.5)F.back=false;
    let goal=F.body;if(go&&aiming)goal=F.body+(F.back?wrap(dl-Math.PI):dl)*.72;else if(!go&&aiming){const d=Math.abs(wrap(F.yaw-F.body));if(d>.8)F.turn=true;if(d<.06)F.turn=false;goal=F.turn?F.body:F.yaw;}
    const oy=F.yaw;F.yaw=wrap(F.yaw+cl(wrap(goal-F.yaw),-dt*13,dt*13));let tw=wrap(F.body-F.yaw);if(Math.abs(tw)>1.75){F.yaw=wrap(F.body-Math.sign(tw)*1.75);tw=Math.sign(tw)*1.75;}
    const beta=go?cl(wrap(mv-F.yaw-(F.back?Math.PI:0)),-1,1):0,sY=Math.sin(F.yaw),cY=Math.cos(F.yaw);
    const W=p=>[S.x+(p[0]*cY+p[2]*sY)*k,S.y+p[1]*k,S.z+(p[2]*cY-p[0]*sY)*k],Lc=p=>{const x=(p[0]-S.x)/k,z=(p[2]-S.z)/k;return [x*cY-z*sY,(p[1]-S.y)/k,x*sY+z*cY];};
    // --- наклон от ускорения: разгон вперёд, остановка назад, поворот внутрь
    const f8=1-Math.exp(-dt*9),axw=(S.vx-F.vx)/Math.max(dt,.004),azw=(S.vz-F.vz)/Math.max(dt,.004);F.vx=S.vx;F.vz=S.vz;const al=Math.hypot(axw,azw),ak=al>30?30/al:1;F.lean[0]+=(axw*ak-F.lean[0])*f8;F.lean[1]+=(azw*ak-F.lean[1])*f8;
    const lm=Math.hypot(...F.lean),la=Math.min(.14,lm*.016)*(S.air?0:1);
    // --- фаза и веса
    F.crouch+=cl((S.crouch?1:0)-F.crouch,-dt*7,dt*7);const cr=ss(F.crouch,0,1);
    F.m+=cl((S.air?F.m:ss(v,.15,1.3))-F.m,-dt*9,dt*14);const m=F.m,wS=ss(v,5,7),wW=1-ss(v,1.7,3.3),w={walk:wW*(1-cr),jog:(1-wW-wS)*(1-cr),sprint:wS*(1-cr),crouch:cr};
    if(w.jog<0)w.jog=0;let st=0,duty=0,sum=0;const K={};for(const g in w){if(w[g]<=0)continue;const G=GAIT[g];K[g]=cl((G.s||1)*(v/G.v)**G.e,G.lo,G.hi);st+=w[g]*G.stride*K[g];duty+=w[g]*G.duty;sum+=w[g];}
    if(v>.05&&!S.air)F.phase=((F.phase+(F.back?-1:1)*v*dt/k/(st/sum))%1+1)%1;duty/=sum;
    F.idleT+=dt;let base=at('Idle_Loop',F.idleT/C.Idle_Loop.dur);if(cr>0)base=blend(base,at('Crouch_Idle_Loop',F.idleT/C.Crouch_Idle_Loop.dur),cr);
    if(m>.001){let L=null,s=0;for(const g in w){if(w[g]<=0)continue;const G=GAIT[g],x=at(G.c,F.phase+G.mid),kk=K[g],c=C[G.c];
        const mean=c.mean??(c.mean=c.f.reduce((q,y)=>q+y.p[2],0)/c.n);x.p[2]=mean+(x.p[2]-mean)*Math.min(1,kk)+(g==='jog'||g==='sprint'?Math.max(0,1-kk)*.15:0);
        for(const t of x.t){const z=t.b[2]*kk;t.b=[t.b[0]+z*Math.sin(beta),t.b[1],z*Math.cos(beta)];}
        s+=w[g];L=L?blend(L,x,w[g]/s):x;}
      base=blend(base,L,m);}
    if(cr>0){const I=at('Idle_Loop',F.idleT/C.Idle_Loop.dur);base={q:base.q.map((q,b)=>isArm[b]?mix(q,I.q[b],cr*(.7-.25*m)):q),p:base.p,t:base.t};} // в приседе руки ближе к телу
    // --- прыжок: толчок, полёт, приземление. Высоту держит физика, таз из клипа только в пределах роста
    let airW=0;if(S.air){if(!F.wasAir){F.airT=0;F.wasAir=true;}F.airT+=dt;F.air=Math.min(1,F.air+dt*16);}else{if(F.wasAir){F.wasAir=false;F.landT=0;F.landV=Math.abs(S.landV||0);F.landRun=v>1.5;F.phase=.94;}F.air=Math.max(0,F.air-dt*11);}
    airW=F.air;if(airW>0){let j=at('Jump_Start',(2+Math.min(1,F.airT/.34)*15)/40,false);const dn=S.air?ss(-S.vert,1.2,4.4):1;j=blend(j,at('Jump_Loop',F.airT/2.5),ss(F.airT,.22,.45));j=blend(j,at('Jump_Land',0,false),dn*.85);
      const b2=blend(base,j,airW);for(const b of upper)if(isArm[b])b2.q[b]=mix(base.q[b],j.q[b],airW*.5);base=b2;}
    F.landT+=dt;if(!S.air&&F.landT<.75){if(!F.landRun&&v<1.2){const u=(1+F.landT*34)/38;const j=at('Jump_Land',u,false);base=blend(base,j,.5*ss(F.landT,0,.05)*(1-ss(F.landT,.3,.7)));}else F.landRun=true;}
    const L=base.q.slice(),p=base.p.slice(),dip=!S.air&&F.landRun&&F.landT<.28?Math.sin(F.landT/.28*Math.PI)*.085:0;
    p[2]-=dip; // таз лежит в системе кости root: там высота это z
    // --- таз: сглаженная высота на бордюре и склоне, наклон корпуса
    if(S.air)F.visY+=(S.y-F.visY)*Math.min(1,dt*30);else F.visY=S.y+cl((F.visY-S.y)*Math.exp(-dt*13),-.4,.4);
    let drop=(F.visY-S.y)/k;const lx=lm>.01?(F.lean[0]*cY-F.lean[1]*sY)/lm:0,lz=lm>.01?(F.lean[0]*sY+F.lean[1]*cY)/lm:0,tilt=a=>ax(lz,0,-lx,a);
    let {G,X}=fk(L,p,OF);G[PV]=mul(tilt(la*.55),G[PV]);
    // --- верх: прицел, перезарядка, удар
    F.aimW=S.aimW;let act=F.act,aW=0,ac=null;if(act){act.t+=dt*act.rate;if(act.t>=act.end){F.act=act=null;}else{aW=Math.min(1,(act.t-(act.from||0))/act.rate/act.fin,(act.end-act.t)/act.rate/act.fout);aW=ss(aW,0,1);ac=at(act.k,act.t/C[act.k].dur,false);}}
    const gunHold=act&&act.k==='Pistol_Reload'?aW:0,aw=ss(S.aimW,0,1)*(1-(act&&act.k!=='Pistol_Reload'?aW:0)),body=Math.max(aw,gunHold);
    let dirv=null,Tl=null;if(S.target){Tl=Lc([S.target.x,S.target.y,S.target.z]);}
    const pitch=Tl?Math.atan2(Tl[1]-1.4,Math.hypot(Tl[0],Tl[2])):0,up=cl(pitch/1.5,-1,1),PG=up>=0?AG.Up:AG.Down,PQ=(up>=0?C.Pistol_Aim_Up:C.Pistol_Aim_Down).f[0].q,au=Math.abs(up),aG=ac?clipG(act.k,ac):null,lf=1-ss(v,5.3,6.8);
    const rc=F.rec<.5?F.rec:9;F.rec+=dt;let ra=null,rb=null;if(rc<.5){ra=C.Pistol_Shoot.f[0];rb=at('Pistol_Shoot',(1+rc*30)/19,false);}
    let ha=null,hb=null,hw=0;F.hitT+=dt;if(F.hitT<.34){ha=C[F.hitK].f[0];hb=at(F.hitK,F.hitT/C[F.hitK].dur*1.15,false);hw=1.7*(1-ss(F.hitT,.16,.34));}
    for(let b=PV+1;b<NB;b++){const a=par[b],n=names[b];
      if(upper.has(b)){
        if(TW[n]!=null){const t=Y(tw*TW[n]);let g=mul(G[a],L[b]);if(n==='spine_01'){if(la)g=mul(tilt(la*.45),g);const s8=m*(wS*.17+w.jog*.12)*(F.back?0:1);if(s8)g=mul(ax(1,0,0,-s8),g);}
          if(aw>0)g=mix(g,mul(t,mix(AG.Neutral[b],PG[b],au)),aw*(1-(n==='spine_01'?.35:0)));
          if(ac)g=mix(g,mul(t,aG[b]),aW*(act.k==='Pistol_Reload'?1:.9));
          if(hw)g=mul(g,mix([0,0,0,1],mul(inv(ha.q[b]),hb.q[b]),hw));
          L[b]=mul(inv(G[a]),g);
        }else{if(aw>0){const wv=leftArm[b]?aw*lf:aw;L[b]=mix(L[b],mix(N0.q[b],PQ[b],au),wv);}
          if(ac)L[b]=mix(L[b],ac.q[b],aW);
          if(rb&&aw>0)L[b]=mul(L[b],mix([0,0,0,1],mul(inv(ra.q[b]),rb.q[b]),aw));}}
      G[b]=mul(G[a],L[b]);X[b]=add(X[a],rot(G[a],OF[b]));}
    // --- руки: ствол точно в цель, левая держит правую
    const chain=(root)=>{for(let b=root+1;b<NB;b++){let a=par[b],in_=false;for(let q=a;q>=0;q=par[q])if(q===root){in_=true;break;}if(!in_)continue;G[b]=mul(G[a],L[b]);X[b]=add(X[a],rot(G[a],OF[b]));}};
    const ik=(a,b,c,T,pole,qc)=>{const A=X[a],l1=len(OF[b]),l2=len(OF[c]);let d=sub(T,A),D=cl(len(d),Math.abs(l1-l2)+.002,(l1+l2)*.9995);d=uni(d);const ca=(l1*l1+D*D-l2*l2)/(2*l1*D),sa=Math.sqrt(Math.max(0,1-ca*ca)),pv=sub(pole,A),pp=uni(add(pv,d,-dot(pv,d))),E=add(add(A,d,l1*ca),pp,l1*sa),H=add(A,d,D);
      G[a]=mul(from(uni(sub(X[b],A)),uni(sub(E,A))),G[a]);X[b]=add(A,rot(G[a],OF[b]));G[b]=mul(G[a],L[b]);X[c]=add(X[b],rot(G[b],OF[c]));G[b]=mul(from(uni(sub(X[c],X[b])),uni(sub(H,X[b]))),G[b]);X[c]=add(X[b],rot(G[b],OF[c]));
      const go_=qc||mul(G[b],L[c]);L[a]=mul(inv(G[par[a]]),G[a]);L[b]=mul(inv(G[a]),G[b]);L[c]=mul(inv(G[b]),go_);G[c]=go_;chain(c);};
    const tRec=rc<.4?Math.exp(-rc*15)*(1-Math.exp(-rc*140)):0;
    if(aw>.001&&Tl){const iw=aw*(1-gunHold);if(iw>.001){const Cn=mid(X);let d=uni(sub(Tl,add(Cn,[0,0,0])));for(let i=0;i<3;i++){const B=face(d),h=add(Cn,rot(B,GR.r)),g=add(h,rot(mul(B,GR.hand),GR.grip));d=uni(sub(Tl,add(g,rot(B,[0,.075,.02]))));}
        const B=face(d),kick=mul(B,ax(1,0,0,-tRec*.13)),Bh=add(Cn,rot(B,add(GR.r,[0,tRec*.012,-tRec*.045]))),pr=add(Cn,rot(B,add(GR.er,[-.05,-.03,0])));
        ik(ID.upperarm_r,ID.lowerarm_r,HR,lerp(X[HR],Bh,iw),lerp(X[ID.lowerarm_r],pr,iw),mix(G[HR],mul(kick,GR.hand),iw));
        const lw=iw*lf;if(lw>.001){const BB=add(Cn,rot(B,add(GR.l,[0,tRec*.012,-tRec*.045+(S.long?.13:0)]))),pl=add(Cn,rot(B,add(GR.el,[.05,-.03,0])));ik(ID.upperarm_l,ID.lowerarm_l,HL,lerp(X[HL],BB,lw),lerp(X[ID.lowerarm_l],pl,lw),mix(G[HL],mul(kick,GR.lhand),lw));}}}
    // --- стопы: опора стоит на месте в мире, высота по земле
    const stand=m<.34&&!S.air,foot=[];
    for(let s=0;s<2;s++){const f=F.feet[s],t=base.t[s],ph=wrap((F.phase-(s?.5:0))*Math.PI*2)/(Math.PI*2),Wt=W(t.b);let lift=0,b=Wt.slice(),yw=0;
      const c=!S.air&&(stand||Math.abs(ph)<duty/2&&t.b[1]<.05);
      if(S.air){f.on=false;f.a=null;f.st=null;f.off=[0,0,0];}
      else if(stand){if(!f.a||!f.on){const q=[Wt[0]+f.off[0],0,Wt[2]+f.off[2]];f.on=true;f.a=q;f.y=F.yaw;f.st=null;f.low=t.b[1];}
        const o=F.feet[1-s],e=Math.hypot(Wt[0]-f.a[0],Wt[2]-f.a[2]),ey=Math.abs(wrap(F.yaw-f.y));if(f.st==null&&(e>.15*k||ey>.55)&&(o.st==null||e>.35))f.st={t:0,a:f.a.slice(),y:f.y};
        if(f.st){f.st.t+=dt/.2;const u=Math.min(1,f.st.t),q=ss(u,0,1);f.a=[f.st.a[0]+(Wt[0]-f.st.a[0])*q,0,f.st.a[2]+(Wt[2]-f.st.a[2])*q];f.y=f.st.y+wrap(F.yaw-f.st.y)*q;lift=Math.sin(u*Math.PI)*.065;if(u>=1)f.st=null;}
        f.off=[f.a[0]-Wt[0],0,f.a[2]-Wt[2]];}
      else if(c&&!f.skip){f.st=null;if(!f.on||!f.a){f.on=true;f.a=[Wt[0]+f.off[0],0,Wt[2]+f.off[2]];f.y=F.yaw;}f.off=[f.a[0]-Wt[0],0,f.a[2]-Wt[2]];if(Math.hypot(f.off[0],f.off[2])>.3*k){f.on=false;f.skip=true;}}
      else{f.on=false;f.st=null;if(!c)f.skip=false;const q=Math.exp(-dt*16);f.off=[f.off[0]*q,0,f.off[2]*q];}
      b[0]+=f.off[0];b[2]+=f.off[2];if(f.on)yw=cl(wrap(f.y-F.yaw),-.9,.9);
      const gy=S.air?S.y:ground(b[0],b[2]);f.g=f.g==null||S.air?gy:f.on&&!f.st?gy:f.g+(gy-f.g)*(1-Math.exp(-dt*28));b[1]+=(f.g-S.y)+lift*k;
      f.lock=f.on&&!f.st;f.world=b;let q=mul(Y(yw),t.q),r=rot(Y(yw),t.r);
      if(!S.air&&t.b[1]<.06){const h=.14*k,fx=Math.sin(F.yaw+yw),fz=Math.cos(F.yaw+yw),g1=ground(b[0]+fx*h,b[2]+fz*h),g0=ground(b[0]-fx*h,b[2]-fz*h);if(Math.abs(g1-g0)<.13*k){const a=-Math.atan2(g1-g0,2*h),e=ax(Math.cos(yw),0,-Math.sin(yw),a);q=mul(e,q);r=rot(e,r);}}
      foot.push({p:add(Lc(b),r),q});}
    // таз опускаем, пока обе ноги достают
    if(!S.air)for(let s=0;s<2;s++){const f=F.feet[s];if(!f.lock&&base.t[s].b[1]>.1)continue;const h=X[ID['thigh_'+SIDE[s]]],t=foot[s].p,l=leg(OF)*.998,dd=(h[0]-t[0])**2+(h[2]-t[2])**2,q=l*l-dd;if(q<=0)continue;const mx=t[1]+Math.sqrt(q)-h[1];drop=Math.min(drop,mx);}
    drop=cl(drop,-.45,.45);if(drop){for(let b=PV;b<NB;b++)X[b]=[X[b][0],X[b][1]+drop,X[b][2]];p[2]+=drop;}
    for(let s=0;s<2;s++){const n=SIDE[s],a=ID['thigh_'+n],b=ID['calf_'+n],c=ID['foot_'+n],kn=add(X[b],[0,0,.35]);ik(a,b,c,foot[s].p,kn,foot[s].q);}
    L[PV]=mul(inv(G[par[PV]]),G[PV]);
    // --- оружие в кисти
    const gq=mul(G[HR],inv(GR.hand)),g=add(X[HR],rot(G[HR],GR.grip)),qw=mul(Y(F.yaw),gq),pw=W(g),gl=v=>add(pw,rot(qw,v));
    F.gun={q:qw,p:gl([0,.075,.02]),show:Math.max(aw,gunHold)>.45};F.muzzle=add(F.gun.p,rot(qw,[0,0,S.long?.36:.22]));F.bat={p:gl([0,.01,.02]),q:mul(qw,ax(1,0,0,.35))};F.lh={p:W(add(X[HL],rot(G[HL],[0,.09,.02]))),q:mul(Y(F.yaw),G[HL])};F.chest=W(X[ID.spine_03]);F.G=G;F.X=X;F.v=v;F.duty=duty;F.W=W;
    let o={q:L,p};if(F.fade<1&&F.src){F.fade=Math.min(1,F.fade+dt/.2);const e=ss(F.fade,0,1);o={q:L.map((q,b)=>mix(F.src.q[b],q,e)),p:lerp(F.src.p,p,e)};if(F.fade>=1)F.src=null;}
    F.saved=grab();F.out=o;put(o);return F.yaw;};
  return F;}
