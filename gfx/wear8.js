/* ===== Ступень 8В · одежда и внешность (0.54) =====
   Жилет, футболка, джинсы, ремень собраны отдельными вещами: берём поверхность тела, дробим, разглаживаем как ткань,
   отодвигаем и режем по точной линии края. Всё идёт одной сеткой с одним материалом, части различает атрибут aM.
   Жилет несёт свою карту: швы, карманы, клапаны, кнопки, строчка, шнуровка, шевроны. Бороды и волосы собраны прядями.
   Координаты: поза покоя, метры, лицо смотрит в +z. */
const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t,bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647;};
export const MATS={tee:0,vest:1,jeans:2,leather:3,metal:4};
/* --- линии кроя: больше нуля внутри вещи, единицы примерно метры --- */
const armhole=(ax,y)=>{const e=.176+.020*S(1.43,1.54,y);if(y>1.418)return e-ax;const d=(Math.hypot((ax-.276)/.100,(y-1.418)/.122)-1)*.095;return Math.min(d,.276-ax);};
export function vestCut(x,y,z,o){const ax=Math.abs(x),front=S(-.045,.0,z);
  const open=o.open?.030+.034*S(1.36,1.05,y):.0035,v=.078*S(1.30,1.545,y)**.8,neckF=ax-Math.max(open,v);
  const neckB=Math.hypot(ax,(z+.052)*.95,(y-1.60)*.75)-.079;
  return Math.min(y-(o.open?1.030+.012*Math.cos(ax*9):1.030),armhole(ax,y),mix(neckB,Math.min(neckF,front<1?9:9),front),1.60-y);}
export function teeCut(x,y,z,o){const ax=Math.abs(x),collar=(1.512-.42*(z-.03))-y+.012*S(.05,.10,ax);
  return Math.min(y-(o.tuck?1.000:.930),o.arms==='none'?armhole(ax,y)-.012:(o.arms==='long'?.688:.332)-ax,collar);}
export const jeanCut=(x,y,z,o)=>Math.min(1.028-y,y-(o.shorts?.405:.080+.055*S(-.04,.05,z)));
export function buildWear8({THREE,CHR,FAB,WIND,textures}){
  const V=THREE.Vector3,B=CHR.bodyGeo,P=B.attributes.position,N=B.attributes.normal,SI=B.attributes.skinIndex,SW=B.attributes.skinWeight,I=B.index.array,RG=CHR.region;
  /* --- тело без швов развёртки --- */
  const wid=new Int32Array(P.count),wp=[],wn=[],ws=[],wr=[],key=new Map();
  for(let i=0;i<P.count;i++){const k=Math.round(P.getX(i)*4000)+'_'+Math.round(P.getY(i)*4000)+'_'+Math.round(P.getZ(i)*4000);let w=key.get(k);if(w===undefined){w=wp.length;key.set(k,w);wp.push([P.getX(i),P.getY(i),P.getZ(i)]);wn.push([0,0,0]);ws.push([0,1,2,3].map(q=>[SI.getComponent(i,q),SW.getComponent(i,q)]));wr.push(RG[i]);}
    wid[i]=w;for(let q=0;q<3;q++)wn[w][q]+=N.getComponent(i,q);}
  for(const n of wn){const l=Math.hypot(...n)||1;n[0]/=l;n[1]/=l;n[2]/=l;}
  const T=[];for(let k=0;k<I.length;k+=3){const a=wid[I[k]],b=wid[I[k+1]],c=wid[I[k+2]];if(a!==b&&b!==c&&a!==c)T.push([a,b,c]);}
  const mixW=(A,Bb,t)=>{const m=new Map();for(const [j,w] of A)if(w)m.set(j,(m.get(j)||0)+w*(1-t));for(const [j,w] of Bb)if(w)m.set(j,(m.get(j)||0)+w*t);const L=[...m].sort((p,q)=>q[1]-p[1]).slice(0,4),s=L.reduce((x,q)=>x+q[1],0)||1;while(L.length<4)L.push([0,0]);return L.map(([j,w])=>[j,w/s]);};
  /* слой: зона, крой, отступ, сглаживание, толщина */
  function layer({use,cut,off,iters=20,sub=1,thick=.004,mat,shape}){
    const m=new Map(),v=[],get=i=>{let k=m.get(i);if(k===undefined){k=v.length;m.set(i,k);v.push({p:wp[i].slice(),b:wp[i],n:wn[i],s:ws[i],r:wr[i]});}return k;};
    let tr=[];for(const t of T)if(t.some(i=>use(wp[i],wr[i])&&cut(...wp[i])>-.05))tr.push(t.map(get));
    for(let s=0;s<sub;s++){const e=new Map(),md=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;let q=e.get(k);if(q===undefined){q=v.length;const A=v[a],Bq=v[b],n=[0,1,2].map(i=>A.n[i]+Bq.n[i]),l=Math.hypot(...n)||1,p=[0,1,2].map(i=>(A.p[i]+Bq.p[i])/2);v.push({p,b:p.slice(),n:n.map(x=>x/l),s:mixW(A.s,Bq.s,.5),r:A.r});e.set(k,q);}return q;};
      const o=[];for(const [a,b,c] of tr){const x=md(a,b),y=md(b,c),z=md(c,a);o.push([a,x,z],[x,b,y],[z,y,c],[x,y,z]);}tr=o;}
    const nb=v.map(()=>new Set()),ec=new Map();for(const t of tr)for(let q=0;q<3;q++){const a=t[q],b=t[(q+1)%3];nb[a].add(b);nb[b].add(a);const k=a<b?a+'_'+b:b+'_'+a;ec.set(k,(ec.get(k)||0)+1);}
    const rim=new Uint8Array(v.length);for(const [k,c] of ec)if(c===1){const [a,b]=k.split('_');rim[a]=rim[b]=1;}
    for(const q of v){const d=off(...q.b);q.o=d;for(let i=0;i<3;i++)q.p[i]=q.b[i]+q.n[i]*d;}
    for(let it=0;it<iters;it++){const old=v.map(q=>q.p.slice());for(let i=0;i<v.length;i++){if(rim[i])continue;const q=v[i],s=[0,0,0];let c=0;for(const j of nb[i]){c++;for(let k=0;k<3;k++)s[k]+=old[j][k];}for(let k=0;k<3;k++)q.p[k]=mix(old[i][k],s[k]/c,.6);
        const d=(q.p[0]-q.b[0])*q.n[0]+(q.p[1]-q.b[1])*q.n[1]+(q.p[2]-q.b[2])*q.n[2];if(d<q.o)for(let k=0;k<3;k++)q.p[k]+=q.n[k]*(q.o-d);}}
    if(shape)for(const q of v)shape(q);
    /* обрезка по линии кроя */
    for(const q of v){q.b=q.p.slice();q.f=cut(...q.p);}const cutV=new Map(),out=[],edge=[];
    const X=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;let q=cutV.get(k);if(q===undefined){const A=v[a],Bq=v[b],t=A.f/(A.f-Bq.f),l=(x,y)=>[0,1,2].map(i=>mix(x[i],y[i],t));q=v.length;v.push({p:l(A.p,Bq.p),b:l(A.b,Bq.b),n:l(A.n,Bq.n),s:mixW(A.s,Bq.s,t),f:0,r:A.r});cutV.set(k,q);}return q;};
    for(const t of tr){const inn=t.filter(i=>v[i].f>0).length;if(!inn)continue;if(inn===3){out.push(t);continue;}
      let [a,b,c]=t;while(inn===1?v[a].f<=0:v[a].f>0){[a,b,c]=[b,c,a];}
      const x=X(a,b),y=X(a,c);if(inn===1){out.push([a,x,y]);edge.push([x,y]);}else{out.push([x,b,c],[x,c,y]);edge.push([y,x]);}}
    const used=new Map(),R={p:[],b:[],e:[],s:[],m:[],ix:[],n:[]},put=(q,p,e)=>{R.p.push(...p);R.b.push(...q.b);R.e.push(e);R.s.push(q.s);R.m.push(mat);R.n.push(...q.n);return R.e.length-1;};
    const nn=v.map(()=>[0,0,0]);for(const [a,b,c] of out){const A=v[a].p,u=[0,1,2].map(i=>v[b].p[i]-A[i]),w=[0,1,2].map(i=>v[c].p[i]-A[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const i of [a,b,c])for(let k=0;k<3;k++)nn[i][k]+=n[k];}
    for(const n of nn){const l=Math.hypot(...n)||1;for(let k=0;k<3;k++)n[k]/=l;}
    const id=i=>{let k=used.get(i);if(k===undefined){k=put(v[i],v[i].p,v[i].f);R.n.splice(k*3,3,...nn[i]);used.set(i,k);}return k;};
    for(const t of out)R.ix.push(...t.map(id));
    /* толщина края: кромка и подгиб внутрь */
    const lip=new Map(),L=i=>{let k=lip.get(i);if(!k){const q=v[i],n=nn[i],p0=q.p,p1=[0,1,2].map(a=>p0[a]-n[a]*thick),p2=[0,1,2].map(a=>p0[a]-n[a]*thick*1.6);k=[put(q,p0,-.001),put(q,p1,-.001)];lip.set(i,k);}return k;};
    for(const [a,b] of edge){const A=L(a),Bq=L(b);R.ix.push(A[0],A[1],Bq[0],Bq[0],A[1],Bq[1]);
      const ea=[0,1,2].map(k=>v[b].p[k]-v[a].p[k]),n=nn[a],o=[ea[1]*n[2]-ea[2]*n[1],ea[2]*n[0]-ea[0]*n[2],ea[0]*n[1]-ea[1]*n[0]],l=Math.hypot(...o)||1;for(const q of [...A,...Bq])for(let k=0;k<3;k++)R.n[q*3+k]+=-o[k]/l*1.4;}
    return R;}
  const nearest=(x,y,z,f)=>{let b=0,d=9;for(let i=0;i<wp.length;i++){if(f&&!f(wr[i]))continue;const p=wp[i],q=(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2;if(q<d){d=q;b=i;}}return b;};
  function solid(g,mat,w){const h=g.index?g.toNonIndexed():g,p=h.attributes.position,n=h.attributes.normal,R={p:[...p.array],b:[...p.array],n:[...n.array],e:[],s:[],m:[],ix:[]};for(let i=0;i<p.count;i++){R.e.push(1);R.m.push(mat);R.ix.push(i);R.s.push(w||ws[nearest(p.getX(i),p.getY(i),p.getZ(i))]);}return R;}
  const TORSO=r=>r===1||r===7||r===4||r===8||r===0||r===2,cache=new Map(),once=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
  /* --- вещи --- */
  const wr1=(x,y,z)=>Math.sin(y*61+x*23+z*31)*Math.sin(y*37-x*41+1.7);
  const vestG=o=>once('v'+(o.open?1:0),()=>layer({mat:1,sub:1,thick:.0055,iters:34,use:(p,r)=>TORSO(r),cut:(x,y,z)=>vestCut(x,y,z,o),off:(x,y,z)=>.021+.010*S(1.20,1.04,y)+.004*S(1.4,1.5,y),
    shape:q=>{const y=q.b[1],low=S(1.24,1.04,y);q.p[0]+=q.n[0]*low*.010;q.p[2]+=q.n[2]*low*.012;const w=.0028*bell(y,1.19,.07)*wr1(...q.b);for(let k=0;k<3;k++)q.p[k]+=q.n[k]*w;if(o.open&&q.b[2]>.02&&Math.abs(q.b[0])<.11){const f=S(.11,.03,Math.abs(q.b[0]));q.p[2]+=f*.010;q.p[0]+=Math.sign(q.b[0])*f*.006*low;}}}));
  const teeG=o=>once('t'+o.arms+(o.vest?1:0)+(o.open?1:0)+(o.tuck?1:0),()=>layer({mat:0,sub:1,thick:.003,iters:o.arms==='long'?14:20,use:(p,r)=>TORSO(r)||r===5,
    cut:(x,y,z)=>{const t=teeCut(x,y,z,o);return o.vest?Math.min(t,.042-vestCut(x,y,z,o)):t;},
    off:(x,y,z)=>{const ax=Math.abs(x),sl=S(.21,.30,ax);return .007+sl*(o.arms==='long'?.005:.013)+(o.tuck?.002:.017*S(1.09,1.01,y))*(1-sl)-(o.arms==='long'?.008*S(.655,.688,ax):0);},
    shape:q=>{const ax=Math.abs(q.b[0]),y=q.b[1],sl=S(.2,.3,ax);const w=sl*(o.arms==='long'?.0042*(bell(ax,.43,.05)+.8*bell(ax,.64,.04)+.25):.003)*Math.sin(ax*(o.arms==='long'?170:88)+q.b[2]*40+y*30)+(1-sl)*.004*S(1.14,1.0,y)*wr1(...q.b);for(let k=0;k<3;k++)q.p[k]+=q.n[k]*w;if(o.arms!=='long'&&sl>0)q.p[1]-=.008*sl*(q.n[1]<0?1:0);}}));
  const jeansG=o=>once('j'+(o.shorts?1:0),()=>layer({mat:2,sub:0,thick:.005,iters:16,use:(p,r)=>r===2||r===8||r===1||r===3,cut:(x,y,z)=>jeanCut(x,y,z,o),off:(x,y,z)=>o.shorts?.010+.020*S(.72,.42,y):.010+.009*S(.90,.6,y)+.013*S(.46,.24,y)+.012*S(.26,.08,y),
    shape:q=>{const [x,y,z]=q.b;const w=o.shorts?.002*wr1(x,y,z):.0045*bell(y,.50,.055)*Math.sin(y*150+z*30)*S(.02,-.06,z)+.006*S(.24,.06,y)*Math.sin(y*105+x*30+z*14)+.0025*bell(y,.90,.06)*Math.sin(y*90+Math.abs(x)*60);for(let k=0;k<3;k++)q.p[k]+=q.n[k]*w;}}));
  const beltG=()=>once('b',()=>{const b=layer({mat:3,sub:0,thick:.004,iters:8,use:(p,r)=>r===8||r===1||r===2,cut:(x,y,z)=>Math.min(1.026-y,y-.990),off:()=>.0155}),i=nearest(0,1.008,.1,r=>r===8||r===1),z=Math.max(...b.p.filter((_,k)=>k%3===2))+.003;
    const g=new THREE.TorusGeometry(.024,.004,6,18).scale(1.15,.8,.9).translate(0,1.008,z+.002),h=new THREE.CylinderGeometry(.021,.021,.006,18).rotateX(Math.PI/2).scale(1.1,.76,1).translate(0,1.008,z);return join([b,solid(g,4,ws[i]),solid(h,4,ws[i])]);});
  /* цепь от пояса к заднему карману */
  const chainG=()=>once('c',()=>{const L=[],n=19,A=[-.150,.985,.055],Bq=[-.105,.950,-.150];for(let i=0;i<n;i++){const t=i/(n-1),a=mix(1.0,-2.1,t),r=mix(.196,.2,Math.sin(t*3.14)),x=-Math.abs(Math.cos(t*Math.PI-1.57))*.055-mix(.15,.105,t),y=mix(A[1],Bq[1],t)-Math.sin(t*Math.PI)*.125,z=mix(A[2],Bq[2],t);
      const g=new THREE.TorusGeometry(.0082,.0021,4,8).scale(1.35,1,1).rotateY(i%2?1.57:0).rotateX(i%2?.5:-.2).rotateZ(mix(-1.0,1.0,t)).translate(x-.012,y,z);L.push(solid(g,4,ws[nearest(x,Math.max(y,.93),z,r=>r===8||r===2)]));}return join(L);});
  const bandG=()=>once('w',()=>layer({mat:3,sub:0,thick:.003,iters:2,use:(p,r)=>(r===5||r===6)&&p[0]>0,cut:(x,y,z)=>x<.5?-1:Math.min(x-.664,.700-x),off:()=>.0045}));
  /* отложной воротник: полоса вдоль горловины жилета */
  const collarG=o=>once('k'+(o.open?1:0)+(o.fold?1:0),()=>{const v=vestG(o),pts=[];for(let i=0;i<v.e.length;i++)if(v.e[i]===0){const x=v.b[i*3],y=v.b[i*3+1];if(y>1.40&&Math.abs(x)<.12)pts.push(i);}
    pts.sort((a,b)=>{const g=i=>Math.atan2(v.b[i*3],-(v.b[i*3+2]+.05));return g(a)-g(b);});if(pts.length<6)return join([]);
    const R={p:[],b:[],n:[],e:[],s:[],m:[],ix:[]},rows=o.fold?[[0,0,0],[.003,.014,.02],[.010,.018,.04],[.022,.002,.02],[.029,-.016,-.002]]:[[0,0,0],[.001,.008,.02],[.003,.015,.04],[.006,.014,.02],[.006,.006,-.002]];
    for(const i of pts){const p=v.p.slice(i*3,i*3+3),y=v.b[i*3+1],h=S(1.40,1.47,y),dx=p[0],dz=p[2]+.052,l=Math.hypot(dx,dz)||1;rows.forEach(([o1,u],k)=>{const q=[p[0]+dx/l*o1*h,p[1]+u*h+.001,p[2]+dz/l*o1*h];R.p.push(...q);R.b.push(p[0],p[1],p[2]);R.n.push(dx/l,k<2?-.2:.6,dz/l);R.e.push(k===rows.length-1?.002:.02);R.s.push(v.s[i]);R.m.push(1);});}
    const w=rows.length;for(let a=0;a<pts.length-1;a++){const A=v.p.slice(pts[a]*3,pts[a]*3+3),Bq=v.p.slice(pts[a+1]*3,pts[a+1]*3+3);if(Math.hypot(A[0]-Bq[0],A[1]-Bq[1],A[2]-Bq[2])>.05)continue;for(let k=0;k<w-1;k++){const i=a*w+k,j=i+w;R.ix.push(i,j,i+1,i+1,j,j+1);}}
    return R;});
  function join(L){const R={p:[],b:[],n:[],e:[],s:[],m:[],ix:[]};for(const q of L){const o=R.e.length;for(const k of ['p','b','n','e','s','m'])for(const x of q[k])R[k].push(x);for(const i of q.ix)R.ix.push(i+o);}return R;}
  function geometry(o){return once('G'+JSON.stringify(o),()=>{const parts=[jeansG(o),teeG(o)];if(o.tuck)parts.push(beltG());if(o.vest){parts.push(vestG(o));if(o.collar)parts.push(collarG(o));}if(o.chain)parts.push(chainG());if(o.band)parts.push(bandG());
      const R=join(parts),g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)),nn=R.n;for(let i=0;i<nn.length;i+=3){const l=Math.hypot(nn[i],nn[i+1],nn[i+2])||1;nn[i]/=l;nn[i+1]/=l;nn[i+2]/=l;}
      f('position',R.p,3);f('normal',nn,3);f('aR',R.b,3);const am=[];R.m.forEach((m,i)=>am.push(m,R.e[i]));f('aM',am,2);const si=[],sw=[];for(const s of R.s)for(const [j,w] of s){si.push(j);sw.push(w);}
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));f('skinWeight',sw,4);g.setIndex(R.ix);g.computeBoundingSphere();return g;});}
  /* какие треугольники тела видны из-под одежды */
  function bodyIndex(o){return once('B'+JSON.stringify([o.arms,o.shorts,o.tuck]),()=>{const h=i=>{const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(RG[i]===0&&y>1.5)return false;if(RG[i]===6)return false;return (RG[i]!==5||o.arms==='long')&&teeCut(x,y,z,o)>.022&&RG[i]!==2||(RG[i]===2||RG[i]===8)&&jeanCut(x,y,z,o)>.03&&y<1.0||y>.95&&y<1.05;},J=[];
    for(let k=0;k<I.length;k+=3)if(!(h(I[k])&&h(I[k+1])&&h(I[k+2])))J.push(I[k],I[k+1],I[k+2]);return J;});}
  /* --- карта жилета: R высота, G строчка, B тень в швах, A металл. Слева перед, справа спина --- */
  const MW=1536,MH=1024,mk=(bg)=>{const c=document.createElement('canvas');c.width=MW;c.height=MH;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=bg;g.fillRect(0,0,MW,MH);g.lineCap='round';g.lineJoin='round';return g;};
  const VMAP=(()=>{const H=mk('#808080'),St=mk('#000'),D=mk('#000'),M=mk('#000'),X=(x,p)=>(x+.25)/.5*768+p*768,Y=y=>(1.6-y)/.6*1024;
    const path=(g,pts,p)=>{g.beginPath();pts.forEach(([x,y,a,b],i)=>i?(a!==undefined?g.quadraticCurveTo(X(a,p),Y(b),X(x,p),Y(y)):g.lineTo(X(x,p),Y(y))):g.moveTo(X(x,p),Y(y)));};
    const seam=(pts,p,dbl=1)=>{for(const [g,w,c] of [[D,22,'rgba(255,255,255,.22)'],[D,9,'rgba(255,255,255,.55)'],[H,13,'#9a9a9a'],[H,4,'#3c3c3c']]){g.strokeStyle=c;g.lineWidth=w;path(g,pts,p);g.stroke();}
      for(let k=0;k<dbl;k++){St.save();St.translate(k?-9:9,k?-5:5);St.strokeStyle='#fff';St.lineWidth=2.6;St.setLineDash([8,5]);path(St,pts,p);St.stroke();St.restore();H.save();H.translate(k?-9:9,k?-5:5);H.strokeStyle='#5c5c5c';H.lineWidth=3;H.setLineDash([8,5]);path(H,pts,p);H.stroke();H.restore();}};
    const snap=(x,y,p,r=9)=>{for(const [g,c,q] of [[D,'rgba(255,255,255,.6)',r+5],[H,'#d8d8d8',r],[M,'#fff',r],[H,'#a8a8a8',r*.5]]){g.fillStyle=c;g.beginPath();g.arc(X(x,p),Y(y),q,0,7);g.fill();}};
    const patchF=(pts,p,lift)=>{D.strokeStyle='rgba(255,255,255,.6)';D.lineWidth=12;path(D,pts,p);D.closePath();D.stroke();H.fillStyle=lift;path(H,pts,p);H.closePath();H.fill();H.strokeStyle='#404040';H.lineWidth=3;H.stroke();St.save();const cx=pts.reduce((a,q)=>a+X(q[0],p),0)/pts.length,cy=pts.reduce((a,q)=>a+Y(q[1]),0)/pts.length;St.translate(cx,cy);St.scale(.88,.86);St.translate(-cx,-cy);St.strokeStyle='#fff';St.lineWidth=2.8;St.setLineDash([8,5]);path(St,pts,p);St.closePath();St.stroke();St.restore();};
    for(const s of [-1,1]){const q=a=>a.map(([x,y,u,v])=>u===undefined?[s*x,y]:[s*x,y,s*u,v]);
      // перед: кокетка, вытачки, планка, карманы
      seam(q([[.055,1.455],[.185,1.440,.12,1.452]]),0,2);seam(q([[.066,1.45],[.071,1.35]]),0,1);seam(q([[.105,1.235],[.112,1.12,.100,1.17],[.118,1.0]]),0,2);seam(q([[.165,1.30],[.158,1.15,.150,1.22],[.165,1.0]]),0,1);
      patchF(q([[.072,1.335],[.150,1.335],[.150,1.245],[.111,1.226],[.072,1.245]]),0,'#949494');patchF(q([[.068,1.352],[.154,1.352],[.154,1.322],[.111,1.302],[.068,1.322]]),0,'#b4b4b4');snap(s*.111,1.316,0,8);
      for(const [g,w,c] of [[D,26,'rgba(255,255,255,.5)'],[H,24,'#a6a6a6'],[H,5,'#2c2c2c']]){g.strokeStyle=c;g.lineWidth=w;path(g,q([[.080,1.075],[.128,1.135]]),0);g.stroke();}St.strokeStyle='#fff';St.lineWidth=2.6;St.setLineDash([8,5]);for(const d of [-.009,.009]){path(St,q([[.080+d,1.075-d*.8],[.128+d,1.135-d*.8]]),0);St.stroke();}St.setLineDash([]);
      for(let k=0;k<6;k++)snap(s*(.047+.004*(k>3?0:1)+(k>4?.006:0)),1.075+k*.052,0,7);
      // спина: рельефы и боковая шнуровка
      seam(q([[.170,1.42],[.142,1.25,.150,1.34],[.146,1.03]]),1,2);
      for(let k=0;k<8;k++){const y=1.065+k*.026;for(const p of [0]){const x0=.176,x1=.196;H.strokeStyle='#c8c8c8';H.lineWidth=6;D.strokeStyle='rgba(255,255,255,.5)';D.lineWidth=10;for(const g of [D,H]){path(g,q([[x0,y],[x1,y+.026]]),p);g.stroke();path(g,q([[x1,y],[x0,y+.026]]),p);g.stroke();}snap(s*x0,y,p,5);snap(s*x1,y,p,5);}}}
    seam([[-.2,1.462],[0,1.452,-.1,1.462],[.2,1.462,.1,1.462]],1,2);seam([[-.23,1.075],[.23,1.075]],1,2);seam([[-.23,1.062],[.23,1.062]],0,1);
    const h=H.getImageData(0,0,MW,MH).data,s=St.getImageData(0,0,MW,MH).data,d=D.getImageData(0,0,MW,MH).data,m=M.getImageData(0,0,MW,MH).data,out=new Uint8Array(MW*MH*4);for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const a=(y*MW+x)*4,b=((MH-1-y)*MW+x)*4;out[b]=h[a];out[b+1]=s[a];out[b+2]=d[a];out[b+3]=m[a];}
    const t=new THREE.DataTexture(out,MW,MH,THREE.RGBAFormat);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t;})();
  /* шевроны на груди: у каждого своё имя */
  const XC='"Sofia XC","Arial Narrow",Impact,sans-serif';
  function flair({name='',rank='',col='#ff7a1a',logo='IC',seed=1}){const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d'),R=rng(seed*977+13),X=x=>(x+.2)/.4*512,Y=y=>(1.5-y)/.3*384;g.textAlign='center';g.textBaseline='middle';
    const thread=(x,y,w,h)=>{g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=.16;g.strokeStyle='#000';g.lineWidth=1;for(let k=-h;k<w;k+=3){g.beginPath();g.moveTo(x+k,y+h);g.lineTo(x+k+h,y);g.stroke();}g.restore();};
    const tag=(t,x,y,w,h,inv)=>{if(!t)return;const px=X(x),py=Y(y),a=(R()-.5)*.05;g.save();g.translate(px,py);g.rotate(a);g.fillStyle=inv?'#101013':'#e9e2d2';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle=col;g.lineWidth=4;g.strokeRect(-w/2+2,-h/2+2,w-4,h-4);g.fillStyle=inv?col:'#121215';let f=h*.8;g.font='900 '+f+'px '+XC;const m=g.measureText(t).width;if(m>w-16)g.font='800 '+f*(w-16)/m+'px '+XC;g.fillText(t,0,2);thread(-w/2,-h/2,w,h);g.restore();};
    // правая грудь носителя: x<0
    tag(name.toUpperCase(),-.112,1.386,112,31,true);tag(rank.toUpperCase(),.112,1.386,112,31,false);
    g.save();g.translate(X(.111),Y(1.275));g.fillStyle='#101013';g.beginPath();g.arc(0,0,38,0,7);g.fill();g.strokeStyle=col;g.lineWidth=5;g.beginPath();g.arc(0,0,35,0,7);g.stroke();g.lineWidth=3;g.beginPath();g.arc(0,0,14,0,7);g.stroke();for(let k=0;k<8;k++){g.beginPath();g.moveTo(Math.cos(k*.785)*4,Math.sin(k*.785)*4);g.lineTo(Math.cos(k*.785)*14,Math.sin(k*.785)*14);g.stroke();}g.fillStyle='#e9e2d2';g.font='800 15px '+XC;g.fillText(logo,0,-24);g.fillText('MC',0,26);thread(-38,-38,76,76);g.restore();
    if(R()<.6){g.save();g.translate(X(-.111),Y(1.268));g.rotate(.785);g.fillStyle='#e9e2d2';g.fillRect(-21,-21,42,42);g.strokeStyle='#121215';g.lineWidth=4;g.strokeRect(-18,-18,36,36);g.rotate(-.785);g.fillStyle='#121215';g.font='800 25px '+XC;g.fillText(['V2','66','45','72'][seed%4],0,2);g.restore();}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
  /* --- материал всей одежды --- */
  const none=new THREE.DataTexture(new Uint8Array(4),1,1);none.needsUpdate=true;
  function cloth(o,build){const C=h=>new THREE.Color(h).convertSRGBToLinear(),U={uC0:{value:C(o.tee)},uC1:{value:C(o.jacket)},uC2:{value:C(o.jeans)},uPl:{value:C(o.plaid??0x101010)},uK:{value:new THREE.Vector4(o.denim?1:0,o.kind==='plaid'?1:o.kind==='leather'?2:0,o.arms==='long'?.688:.332,o.open?1:0)},uVM:{value:VMAP},uFr:{value:o.flair||none},uBk:o.back||{value:null},uBo:{value:0},uB8:{value:build},uFlap:{value:0},uWT:WIND,uFD:FAB.d,uFL:FAB.l,uFC:FAB.c};
    if(!o.back)U.uBk={value:none};
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,side:THREE.DoubleSide,envMapIntensity:.5});m.userData.uFlap=U.uFlap;m.userData.uBo=U.uBo;m.userData.fr=U.uFr;
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
      sh.vertexShader='attribute vec3 aR;attribute vec2 aM;varying vec3 vR;varying vec3 vRN;varying vec2 vM;uniform float uB8,uFlap,uWT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vR=aR;vRN=normal;vM=aM;
{float y=aR.y,fr=smoothstep(-.06,.09,aR.z),b=exp(-pow((y-1.12)/.14,2.)),c=exp(-pow((y-1.36)/.13,2.)),lim=smoothstep(.2,.3,abs(aR.x));
 float d=max(uB8,0.)*(b*.074*fr+c*.016*fr+.010*smoothstep(1.02,.6,y)*(1.-smoothstep(.5,.25,y)))+min(uB8,0.)*(b*.030+c*.014)*fr;
 d*=mix(1.,.35,lim);d+=lim*uB8*.007*step(1.3,y);vec3 n0=normalize(vec3(normal.x,normal.y*.25,normal.z)+1e-5);transformed+=n0*d;
 float fl=(aM.x>.5&&aM.x<1.5?smoothstep(1.26,1.03,y):aM.x<.5?smoothstep(1.05,.95,y)*.7+.18*smoothstep(.24,.33,abs(aR.x)):aM.x<2.5?.25*smoothstep(.32,.05,y):0.)*uFlap;
 transformed.z-=fl*(.034+.026*sin(uWT*15.+aR.x*31.+y*9.));transformed.y+=fl*.013*sin(uWT*11.+aR.x*17.);}`);
      sh.fragmentShader=`varying vec3 vR;varying vec3 vRN;varying vec2 vM;uniform vec3 uC0,uC1,uC2,uPl;uniform vec4 uK;uniform sampler2D uVM,uFr,uBk,uFD,uFL,uFC;uniform float uBo;
float h31(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n31(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tri(sampler2D t,float s){vec3 b=pow(abs(normalize(vRN)),vec3(5.));b/=b.x+b.y+b.z;vec3 c=texture2D(t,vR.zy*s).rgb*b.x+texture2D(t,vR.xz*s).rgb*b.y+texture2D(t,vR.xy*s).rgb*b.z;return dot(c,vec3(.3,.59,.11));}
float gH=0.,gR=.9,gMe=0.;\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float K=floor(vM.x+.5),E=vM.y,ax=abs(vR.x),far=clamp(length(fwidth(vR))*90.,0.,1.),near=1.-far,ew=fwidth(E)+.0004;vec3 c;
 #define STITCH(d,s) (smoothstep(.0011+ew*.5,.0004,abs(E-(d)))*step(.35,fract(s))*near)
 float along=(vR.x+vR.y*1.3+vR.z)*150.;float rimk=1.-smoothstep(0.,.0035,E);
 if(K<.5){float f=tri(uFC,5.);c=uC0*clamp(f*1.7,.72,1.25);gH=f*.0012*near;gR=.93;
  if(uK.y>.5&&uK.y<1.5){vec2 q=vec2(ax>.22?vR.y*8.+vR.z*8.:vR.x*9.,ax>.22?ax*9.:vR.y*9.);vec2 b=smoothstep(.58,.66,fract(q))*(1.-smoothstep(.90,.98,fract(q)));c=mix(c,uPl*.7,clamp(b.x+b.y,0.,1.)*.62);c*=1.-.35*b.x*b.y;c+=vec3(.06)*(step(.95,fract(q.x*3.))+step(.95,fract(q.y*3.)))*near;}
  if(uK.y>1.5){float l=tri(uFL,3.);c=uC0*clamp(l*2.4,.5,1.5);gR=.55;gH=l*.002*near;}
  float cuff=ax>.2?uK.z-ax:9.;c*=1.-.30*smoothstep(.0025,.0,abs(cuff-(uK.z>.5?.032:.022)));c*=1.-.35*smoothstep(.0022,.0,abs(E-.017))*step(1.44,vR.y)*step(ax,.14);c*=1.-.5*rimk;
  c*=.80+.28*n31(vR*vec3(26.,15.,26.));}
 else if(K<1.5){bool front=vRN.z>0.;vec2 uv=vec2((vR.x+.25)*.999+(front?0.:.5),(vR.y-1.)/.6);vec4 m=texture2D(uVM,uv);float side=smoothstep(.20,.24,ax);
  vec2 du=dFdx(uv),dv=dFdy(uv);if(abs(du.x)+abs(dv.x)>.2){m=vec4(.5,0.,0.,0.);}
  float l=uK.x>.5?tri(uFD,5.):tri(uFL,3.2);c=uC1*(uK.x>.5?clamp(l*2.3,.5,1.5):clamp(l*2.2,.55,1.6));
  float wear=n31(vR*vec3(34.,30.,34.))*.6+n31(vR*95.)*.4;
  if(uK.x>.5){c*=.88+.12*sin((vR.x+vR.y*1.2+vR.z)*900.)*near;float fade=smoothstep(.45,.75,wear)*.35+smoothstep(.55,.72,m.r)*.35;c=mix(c,c*1.9+.02,fade);gR=.95;}
  else{c+=uC1*smoothstep(.55,.8,wear)*.9+vec3(.012,.010,.008)*smoothstep(.56,.75,m.r);gR=mix(.50,.72,wear);}
  c*=1.-.62*m.b;vec3 th=uK.x>.5?vec3(.42,.26,.10):vec3(.16,.15,.135);c=mix(c,th,m.g*.85*mix(1.,.45,far));
  c=mix(c,th,max(STITCH(.0085,along),STITCH(.0135,along+.4))*.9);c*=1.-.45*smoothstep(.004,.0,abs(E-.011))*near*.6;
  gH=l*.0022*near+(m.r-.5)*.0052-rimk*.002+smoothstep(.0,.004,E)*.0012;gMe=m.a;c=mix(c,vec3(.62,.60,.56),m.a);gR=mix(gR,.28,m.a);
  if(front){vec2 q=vec2((vR.x+.2)/.4,(vR.y-1.2)/.3);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 f=texture2D(uFr,q);float a=smoothstep(.3,.7,f.a)*uBo;c=mix(c,f.rgb/max(f.a,.01)*.62,a);gR=mix(gR,.92,a);gH+=a*.0022+a*dot(f.rgb,vec3(.33))*.0006;gMe*=1.-a;}}
  else if(uBo>.5){vec2 q=vec2(.5-vR.x/.325,(vR.y-1.085)/.375);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 f=texture2D(uBk,q);float a=smoothstep(.35,.65,f.a);c=mix(c,f.rgb*.72,a);gR=mix(gR,.92,a);gH=mix(gH,gH*.25,a)+a*.0026;}}}
 else if(K<2.5){float f=tri(uFD,4.);c=uC2*clamp(f*2.2,.5,1.5);float w=n31(vR*vec3(40.,24.,40.));
  c*=1.+.55*smoothstep(.10,.0,abs(vR.y-.66))*smoothstep(.0,.06,vR.z)*.7+.45*smoothstep(.07,.0,abs(vR.y-.50))*smoothstep(-.02,.05,vR.z);c*=.84+.30*w;gR=.94;gH=f*.0014*near;
  float seam=1.-smoothstep(.0,.0022,abs(vR.z+.030+.02*(1.-vR.y)))*0.;float os=smoothstep(.0045,.0,abs(vR.z+.038))*step(.14,ax);c*=1.-.35*os;gH-=os*.0015;
  // задние карманы, передние карманы, гульфик
  if(vRN.z<-.2&&vR.y>.80){vec2 q=vec2(ax-.083,vR.y-.900);vec2 a=abs(q)-vec2(.043,.048);float d=max(max(a.x,a.y),(-q.y-.030)-(.043-abs(q.x))*.42);float ln=smoothstep(.0016+ew,.0004,abs(d+.004))*step(.35,fract((q.x+q.y)*120.));c*=1.-.5*smoothstep(.003,.0,abs(d));c=mix(c,vec3(.36,.22,.09),ln*near*.8);gH+=smoothstep(.001,-.001,d)*.0022;}
  if(vRN.z>.1&&vR.y>.90){float d=length(vec2(ax-.150,vR.y-1.02))-.075;float s=smoothstep(.0018,.0004,abs(d-.004))*step(.045,ax);c*=1.-.45*smoothstep(.003,.0,abs(d))*step(.045,ax);c=mix(c,vec3(.36,.22,.09),s*near*.8);float fl=smoothstep(.0014,.0004,abs(vR.x-.022))*step(.905,vR.y);c=mix(c,vec3(.36,.22,.09),fl*near*.8);c*=1.-.4*smoothstep(.0025,.0,abs(vR.x));}
  c=mix(c,vec3(.36,.22,.09),STITCH(.014,along)*.7);c*=1.-.35*rimk;}
 else if(K<3.5){float l=tri(uFL,4.);c=vec3(.022,.017,.013)*clamp(l*2.4,.5,1.6);gR=.5;gH=l*.0012*near;c=mix(c,vec3(.10,.08,.06),STITCH(.005,along)*.8);}
 else{c=vec3(.58,.56,.52);gR=.24;gMe=1.;}
 diffuseColor.rgb=c;}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMe;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-gr);}`);};
    m.customProgramCacheKey=()=>'wear8';return m;}
  return {geometry,bodyIndex,cloth,flair,VMAP,nearest};}
