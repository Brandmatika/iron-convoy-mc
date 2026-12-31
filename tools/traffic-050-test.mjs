/* Движение без картинки: 10 минут города и 10 минут трассы. Машины не проезжают друг сквозь друга и не стоят вечно. */
import assert from 'node:assert/strict';
import {makeCity,idm,IDM,raceDecide,raceGapAhead,raceLaneAt,makePass} from '../gfx/traffic8.js';
let seed=+(process.argv[2]||7);const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
const P=60,RC=[];for(let k=-3;k<=4;k++)RC.push(k*P-P/2);const DIRS=[[0,1],[1,0],[0,-1],[-1,0]],BR=[-90,30,150];
const edgeOK=(a,b,na,nb)=>b!==nb&&Math.min(RC[b],RC[nb])<38&&Math.max(RC[b],RC[nb])>82?BR.includes(RC[a]):true;
const pen=(a,b)=>{const s=Math.sin(a.h),c=Math.cos(a.h),v=Math.sin(b.h),u=Math.cos(b.h),dx=b.x-a.x,dz=b.z-a.z,A=Math.abs(s*v+c*u),B=Math.abs(s*u-c*v);
  return Math.min(a.L+b.L*A+b.W*B-Math.abs(dx*s+dz*c),a.W+b.L*B+b.W*A-Math.abs(dx*c-dz*s),b.L+a.L*A+a.W*B-Math.abs(dx*v+dz*u),b.W+a.L*B+a.W*A-Math.abs(dx*u-dz*v));};
{ // сама модель: стоит в 2 м, едет с дистанцией 1,2 с
  let x=0,v=0;for(let i=0;i<6000;i++){v=Math.max(0,v+idm(v,14,60-x,v)*.02);x+=v*.02;}assert(60-x>1.6&&60-x<2.6,'остановка у бампера: '+(60-x));
  assert(idm(0,14,Infinity,0)<=IDM.a+1e-9);}
function city(extra,label,minutes=10){const C=makeCity({RC,DIRS,edgeOK,rnd}),T=[];
  while(T.length<21){const a=Math.floor(rnd()*8),b=Math.floor(rnd()*8),dir=Math.floor(rnd()*4),[da,db]=DIRS[dir],pa=a-da,pb=b-db;if(pa<0||pa>7||pb<0||pb>7||!edgeOK(pa,pb,a,b))continue;const f=.2+rnd()*.5,bike=T.length>15;
    const t={id:T.length,ai:true,tn:[a,b],dir,x:RC[pa]+(RC[a]-RC[pa])*f-db*3.8,z:RC[pb]+(RC[b]-RC[pb])*f+da*3.8,h:Math.atan2(da,db),speed:0,v:0,max:9.7+rnd()*7,L:bike?1.15:2.2+rnd()*.5,W:bike?.45:1.02,go:0,wait:0};if(extra(0).every(o=>Math.hypot(o.x-t.x,o.z-t.z)>9)&&T.every(o=>Math.hypot(o.x-t.x,o.z-t.z)>9))T.push(t);}
  let worst=0,longest=0,off=0,minGo=1e9;const dt=1/30;
  for(let i=0;i<minutes*1800;i++){const E=extra(i*dt),obs=T.concat(E);
    for(const t of T){const yaw=C.step(t,dt,obs,i%9000>4500?1:0);t.h=yaw;t.x+=Math.sin(yaw)*t.speed*dt;t.z+=Math.cos(yaw)*t.speed*dt;t.v=t.speed;t.go+=t.v*dt;t.wait=Math.abs(t.v)<.3?t.wait+dt:0;longest=Math.max(longest,t.wait);if(process.env.DBG&&Math.abs(t.wait-25)<.017)console.log('стоит',(i*dt)|0,t.id,'xz',t.x.toFixed(1),t.z.toFixed(1),'h',t.h.toFixed(2),'dir',t.dir,t.nd,'pass',t.pass,'off',(t.off||0).toFixed(1),'det',t.detour?.to?.toFixed(1),'waitT',(t.waitT||0).toFixed(1),'ask',(t.askT||0).toFixed(0),JSON.stringify(t.dbg));
      const nx=Math.min(...RC.map(r=>Math.abs(t.x-r))),nz=Math.min(...RC.map(r=>Math.abs(t.z-r)));off=Math.max(off,Math.min(nx,nz));}
    for(let a=0;a<T.length;a++){for(let b=a+1;b<T.length;b++){const d=pen(T[a],T[b]);if(d>worst){worst=d;if(process.env.DBG&&d>.05)console.log(i*dt|0,d.toFixed(2),[T[a],T[b]].map(q=>[q.id,q.tn,q.dir,q.nd,q.pass,q.x.toFixed(1),q.z.toFixed(1),q.h.toFixed(2),q.v.toFixed(1),(q.off||0).toFixed(1)].join('|')).join(' '));}}
      for(const e of E)if(!e.move){const d=pen(T[a],e);if(d>worst){worst=d;if(process.env.DBG)console.log('obs',(i*dt).toFixed(1),d.toFixed(2),e.x,e.z,'car',T[a].x.toFixed(1),T[a].z.toFixed(1),T[a].h.toFixed(2),'v',T[a].v.toFixed(1),'dir',T[a].dir,T[a].nd,'off',T[a].off.toFixed(2),T[a].detour?.to);}}}}
  for(const t of T)minGo=Math.min(minGo,t.go);
  const avg=T.reduce((a,t)=>a+t.go,0)/T.length/(minutes*60)*3.6;
  console.log(label,'наложение',worst.toFixed(3),'м · дольше всех стояли',longest.toFixed(0),'с · средняя',avg.toFixed(0),'км/ч · от оси улицы',off.toFixed(1),'м · меньше всех проехал',minGo.toFixed(0),'м');
  assert(worst<.03,label+': машины прошли друг сквозь друга '+worst);assert(longest<60,label+': вечная пробка '+longest);assert(off<7.2,label+': выехали на тротуар '+off);}
city(()=>[],'город');
const lying=[{x:33.8,z:-60,h:1.2,v:0,L:1.15,W:.6},{x:-93.8,z:60,h:.3,v:0,L:1.15,W:.6},{x:86.2,z:-118,h:0,v:0,L:2.3,W:1.03}].map(o=>({...o,x:o.x}));
city(()=>lying,'город, лежат байки и стоит авария');
{const cv=t=>Array.from({length:9},(_,i)=>{const s=(t*13-i*4.2),k=((s%960)+960)%960;let x,z,h;const A=210-180;if(k<240){x=-210+k;z=-30+3.8*1;h=Math.PI/2;}else if(k<480){x=30-3.8;z=-30+(k-240)*.75;h=0;}else if(k<720){x=30-(k-480);z=150-3.8;h=-Math.PI/2;}else{x=-210+3.8;z=150-(k-720)*.75;h=Math.PI;}return {x,z,h,v:13,L:1.15,W:.45,move:true};});
 city(cv,'город, колонна едет насквозь');}
{ // трасса
  const lanes={1:[2,6],'-1':[-2,-6]},T=[];for(let i=0;i<26;i++){const dir=i&1?1:-1;T.push({s:i*46,dir,lane:lanes[dir][(i>>1)%2],speed:22+rnd()*8,max:22.2+rnd()*8.3,L:i%7?2.35:1.2,W:i%7?1.05:.45});}
  let worst=0,ch=0;const dt=1/30,LEN=1400;for(const t of T)t.v=t.speed;
  for(let i=0;i<18000;i++){for(const t of T){const near=T.map(o=>o===t?t:{...o,s:t.s+((o.s-t.s+LEN*1.5)%LEN)-LEN/2,ref:o});const was=t.change;raceDecide(t,dt,lanes[t.dir],near,rnd);if(t.change&&!was)ch++;t.lane=raceLaneAt(t,dt);
      let q=raceGapAhead(t,t.lane,near);if(t.change){const r=raceGapAhead(t,t.change.to,near);if(r.g<q.g)q=r;}
      t.speed=Math.max(0,t.speed+idm(t.speed,t.max,q.g,q.dv)*dt);t.s=(t.s+t.dir*t.speed*dt+LEN)%LEN;t.v=t.speed;}
    for(let a=0;a<26;a++)for(let b=a+1;b<26;b++){const A=T[a],B=T[b];let d=Math.abs(A.s-B.s);d=Math.min(d,LEN-d);worst=Math.max(worst,Math.min(A.L+B.L-d,A.W+B.W-Math.abs(A.lane-B.lane)));}}
  console.log('трасса: наложение',worst.toFixed(3),'м · перестроений за 10 минут',ch);assert(worst<=0,'трасса: наложение');assert(ch>5&&ch<900);}
{const p=makePass(),c={x:0,z:0,h:0,v:10,L:2.3,W:1};let r=null;for(let z=-10;z<10;z+=.4)r=p.step({x:1.9,z,h:0},25,[c],.016)||r;assert(r&&r.pts>10&&r.gap<.6);const a=r.pts;r=null;p.reset();for(let z=-10;z<10;z+=.4)r=p.step({x:2.7,z,h:0},25,[c],.016)||r;assert(r&&r.pts<a,'меньше зазор — больше уважения');}
console.log('ok: движение 0.50');
