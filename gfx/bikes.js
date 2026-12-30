/* ===== Байки: настоящие детали исходных моделей =====
   Колёса не рисуются заново: из файла берутся шина, обод, спицы и тормозной диск.
   Что крутится, решает форма: деталь целиком внутри колеса и круглая вокруг оси
   (или повторяется по кругу, как спицы и болты). Суппорт, маятник, вилка, крыло и
   выхлоп этому условию не отвечают и остаются на раме.
   Материалы: цвет, шероховатость и металл каждой детали пишутся в вершины, картинки
   модели собираются в один атлас, поэтому на байк хватает 1–2 материалов. */

/* items: [{P}] — несвёрнутые треугольники в координатах байка. Возвращает spin[] (0, 1 перёд, 2 зад) и оси. */
function islandsOf(items){const isl=[];
  items.forEach((it,mi)=>{const P=it.P,n=P.count/3,par=new Int32Array(n),seen=new Map();for(let i=0;i<n;i++)par[i]=i;
    const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
    for(let v=0;v<n*3;v++){const k=Math.round(P.getX(v)*6000)+','+Math.round(P.getY(v)*6000)+','+Math.round(P.getZ(v)*6000),t=v/3|0,o=seen.get(k);if(o===undefined)seen.set(k,t);else{const a=find(o),b=find(t);if(a!==b)par[a]=b;}}
    const m=new Map();for(let t=0;t<n;t++){const r=find(t);let a=m.get(r);if(!a)m.set(r,a=[]);a.push(t);}
    it.spin=new Uint8Array(n);it.tyre=new Uint8Array(n);for(const tris of m.values())isl.push({mi,tris,P});});
  return isl;}

/* Передок, который автор модели оставил повёрнутым: выпрямляется вокруг рулевой оси.
   Ось находится сама: нормаль колеса и поперечная ось байка обе ей перпендикулярны. */
export function straightenFront(THREE,items,ref,pivot){
  const isl=islandsOf(items),V=(x,y,z)=>new THREE.Vector3(x,y,z);let best=null,bw=0;
  const box=s=>{const lo=[9,9,9],hi=[-9,-9,-9];for(const t of s.tris)for(let v=t*3;v<t*3+3;v++)[s.P.getX(v),s.P.getY(v),s.P.getZ(v)].forEach((q,i)=>{lo[i]=Math.min(lo[i],q);hi[i]=Math.max(hi[i],q);});return s.b={lo,hi,c:lo.map((q,i)=>(q+hi[i])/2)};};
  for(const s of isl){const {lo,hi,c}=box(s);if(Math.hypot(c[1]-ref[0],c[2]-ref[1])>.09)continue;const h=hi[1]-lo[1];if(h>bw&&h<ref[2]*2.2){bw=h;best=s;}}
  if(!best||bw<ref[2]*1.5)return 0;
  const c=best.b.c,C=[[0,0,0],[0,0,0],[0,0,0]];for(const t of best.tris)for(let v=t*3;v<t*3+3;v++){const q=[best.P.getX(v)-c[0],best.P.getY(v)-c[1],best.P.getZ(v)-c[2]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i][j]+=q[i]*q[j];}
  const tr=C[0][0]+C[1][1]+C[2][2];let n=V(1,.01,.02);for(let k=0;k<60;k++){const q=n.toArray(),o=[0,1,2].map(i=>tr*q[i]-(C[i][0]*q[0]+C[i][1]*q[1]+C[i][2]*q[2]));n.set(...o).normalize();}
  if(n.x<0)n.negate();const ang=Math.acos(Math.min(1,n.x));if(ang<.03)return 0;
  const X=V(1,0,0),ax=n.clone().cross(X).normalize();if(ax.y<0)ax.negate();const fwd=V(0,-ax.z,ax.y).normalize();if(fwd.z<0)fwd.negate();
  const Q=new THREE.Quaternion().setFromUnitVectors(n,X),p0=V(0,...pivot),w=V(...c).sub(p0).applyQuaternion(Q).add(p0),dx=-w.x,v=V(),done=new Map();
  for(const s of isl){const m=V(...s.b.c);if(m.clone().sub(p0).dot(fwd)<-.10||m.z<.36)continue;const N=items[s.mi].geo.attributes.normal;
    for(const t of s.tris)for(let i=t*3;i<t*3+3;i++){v.fromBufferAttribute(s.P,i).sub(p0).applyQuaternion(Q).add(p0);s.P.setXYZ(i,v.x+dx,v.y,v.z);if(N){v.fromBufferAttribute(N,i).applyQuaternion(Q);N.setXYZ(i,v.x,v.y,v.z);}}}
  return ang;}

export function wheelParts(items,refs,widths,weld){
  const isl=islandsOf(items);
  const about=(s,ay,az)=>{let R=0,X=0,rm=9,x0=9,x1=-9,y0=9,y1=-9,z0=9,z1=-9,cy=0,cz=0,cx=0,mask=0;for(const t of s.tris){let my=0,mz=0;for(let v=t*3;v<t*3+3;v++){const x=s.P.getX(v),y=s.P.getY(v)-ay,z=s.P.getZ(v)-az;const q=Math.hypot(y,z);R=Math.max(R,q);rm=Math.min(rm,q);X=Math.max(X,Math.abs(x));x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z);my+=y/3;mz+=z/3;cx+=x/3;}cy+=my;cz+=mz;mask|=1<<((Math.floor((Math.atan2(my,mz)/Math.PI+1)*12)+24)%24);}
    const n=s.tris.length;let bits=0;for(let m=mask;m;m&=m-1)bits++;return {R,X,rm,x0,x1,y0,y1,z0,z1,cy:cy/n,cz:cz/n,cx:cx/n,bits,n};};
  const axles=refs.map(([ay,az,r],k)=>{ // шина уточняет ось и радиус
    let best=null,bs=0;for(const s of isl){const a=about(s,ay,az);if(a.bits<20||a.R<r*.8||a.R>r*1.22||a.X>widths[k]*.5+.12)continue;const h=(a.y1-a.y0)/2,d=(a.z1-a.z0)/2;if(Math.abs(h-d)>r*.06)continue;const sc=Math.max(h,d)*10+(a.x1-a.x0);if(sc>bs){bs=sc;best={y:ay+(a.y0+a.y1)/2,z:az+(a.z0+a.z1)/2,r:Math.max(h,d),half:Math.max(Math.abs(a.x0),Math.abs(a.x1)),cx:(a.x0+a.x1)/2,s};}}
    if(!best)return {y:ay,z:az,r,half:widths[k]*.5,cx:0,guess:1};
    // точная ось: окружность через внешние точки шины (метод наименьших квадратов), иначе колесо бьёт
    const s=best.s,pt=[];for(const t of s.tris)for(let v=t*3;v<t*3+3;v++)pt.push([s.P.getY(v),s.P.getZ(v)]);
    for(let q=0;q<4;q++){const far=new Array(48).fill(null);for(const p of pt){const y=p[0]-best.y,z=p[1]-best.z,R=Math.hypot(y,z),i=((Math.atan2(y,z)/Math.PI+1)*24|0)%48;if(!far[i]||R>far[i][2])far[i]=[y,z,R];}
      const f=far.filter(x=>x&&x[2]>best.r*.93);if(f.length<12)break;let my=0,mz=0,yy=0,zz=0,yz=0,yr=0,zr=0,mr=0;for(const [y,z,R] of f){const e=R-best.r,c=y/R,d=z/R;yy+=c*c;zz+=d*d;yz+=c*d;yr+=c*e;zr+=d*e;my+=c;mz+=d;mr+=e;}
      const n=f.length;yy-=my*my/n;zz-=mz*mz/n;yz-=my*mz/n;yr-=my*mr/n;zr-=mz*mr/n;const D=yy*zz-yz*yz;if(Math.abs(D)<1e-6)break;const dy=(yr*zz-zr*yz)/D,dz=(zr*yy-yr*yz)/D;best.y+=dy;best.z+=dz;best.r+=(mr-my*dy-mz*dz)/n;}
    delete best.s;return best;});
  axles.forEach((ax,k)=>{const cand=[],sig=new Map();
    for(const s of isl){if(s.k)continue;const a=about(s,ax.y,ax.z);if(a.R>ax.r*1.015||a.X>ax.half+.075)continue;const rc=Math.hypot(a.cy,a.cz);
      if(a.bits>=20&&rc<ax.r*.12){s.k=k+1;if(a.R>ax.r*.93&&a.rm>ax.r*.5)s.tyre=1;continue;}
      const key=a.n+'/'+Math.round(rc/ax.r*28);cand.push([s,a,rc,key]);if(!sig.has(key))sig.set(key,new Set());sig.get(key).add(Math.round(Math.atan2(a.cy,a.cz)/Math.PI*8));}
    for(const [s,a,rc,key] of cand)if(sig.get(key).size>=3||a.R<ax.r*.10)s.k=k+1;});
  for(const s of isl)if(s.k)for(const t of s.tris){items[s.mi].spin[t]=s.k;if(s.tyre)items[s.mi].tyre[t]=1;}
  // модель-слиток: деталей нет, колесо вырезается по объёму; вилка, маятник и суппорт шире диска и остаются.
  // Шина под крылом срослась с ним, поэтому берётся открытая половина, вторая — она же, повёрнутая на 180°.
  if(weld)for(const it of items){const P=it.P;it.drop=new Uint8Array(P.count/3);for(let t=0;t<P.count/3;t++)for(let k=0;k<2;k++){const [ay,az,r]=refs[k],[wo,wi,dz]=weld[k];let R=0,rm=9,X=0,side=0;for(let v=t*3;v<t*3+3;v++){const y=P.getY(v)-ay,z=P.getZ(v)-az,q=Math.hypot(y,z);R=Math.max(R,q);rm=Math.min(rm,q);X=Math.max(X,Math.abs(P.getX(v)));side+=-y*.9+z*dz;}
      if(R>r*1.03)continue;if(rm>r*.72){if(side>0&&X<wo){it.spin[t]=k+1;it.tyre[t]=1;}else if(side<=0&&X<wo*.8&&R<r*.99)it.drop[t]=1;else continue;break;}
      if(X<wi){it.spin[t]=k+1;break;}}}
  const list=isl.map(s=>{const a=about(s,0,0);return {mi:s.mi,k:s.k||0,tris:s.tris,x0:a.x0,x1:a.x1,y0:a.y0,y1:a.y1,z0:a.z0,z1:a.z1};});
  return {axles,list};}

const lum=(r,g,b)=>r*.3+g*.59+b*.11;
/* Материал одной модели. mats — исходные материалы GLTF. */
/* солнце и фары на хроме не превращаются в светящийся шар */
export function softSpec(m,lim=.55){const prev=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=function(sh,r){prev.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float sp=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));reflectedLight.directSpecular*=sp>0.?'+lim.toFixed(2)+'*(1.-exp(-sp/'+lim.toFixed(2)+'))/sp:1.;}\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect=min(clearcoatSpecularDirect,vec3(.5));\n#endif');};
  m.customProgramCacheKey=function(){return key.call(this)+'|ss'+lim;};return m;}
export function bikeMaterial(THREE,mats,key){
  const tex=mats.filter(m=>m.map&&m.map.image),single=mats.length===1&&tex.length===1&&mats[0].normalMap;
  const rect=new Map();let map=null,base={};
  if(single){const s=mats[0];map=s.map;base={normalMap:s.normalMap,roughnessMap:s.roughnessMap,metalnessMap:s.metalnessMap,normalScale:s.normalScale};rect.set(s,null);}
  else{const imgs=[...new Set(tex.map(m=>m.map.image))],n=imgs.length+1,g=Math.ceil(Math.sqrt(n)),S=n<=2?1024:g*256>1024?2048:1024,c=S/ (n<=2?1:g);
    // одна картинка — она и есть атлас, белый уголок нужен для деталей без текстуры
    const cv=document.createElement('canvas');cv.width=n<=2?S+64:S;cv.height=S;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,S);
    imgs.forEach((im,i)=>{const px=n<=2?0:(i+1)%g*c,py=n<=2?0:Math.floor((i+1)/g)*c;try{x.drawImage(im,px,py,c,c);}catch(e){}
      for(const m of tex)if(m.map.image===im)rect.set(m,[(px+2)/cv.width,(py+2)/S,(c-4)/cv.width,(c-4)/S]);});
    const w=n<=2?[(S+32)/cv.width,.5,0,0]:[c/2/S,c/2/S,0,0];rect.set('white',w);
    map=new THREE.CanvasTexture(cv);map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;}
  const mat=new THREE.MeshStandardMaterial(Object.assign({name:'bike:'+key,map,vertexColors:true,roughness:1,metalness:1,envMapIntensity:1.25},base));
  mat.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 aRM;varying vec2 vRM;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=aRM;');
    sh.fragmentShader='varying vec2 vRM;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*vRM.x,.13,1.);'+(single?'\nfloat bC=smoothstep(.16,.42,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));roughnessFactor=mix(roughnessFactor,.2,bC);':'')).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=vRM.y;'+(single?'metalnessFactor=max(metalnessFactor,bC);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.57,.59),bC*.8);':''));};
  mat.customProgramCacheKey=()=>'bike-rm'+(single?'1':'');softSpec(mat);
  /* геометрия (без индекса) получает цвет, uv атласа и aRM; tune — подстройка по имени материала */
  const dress=(geo,m,tune)=>{const n=geo.attributes.position.count,U=geo.attributes.uv,col=new Float32Array(n*3),rm=new Float32Array(n*2),uv=new Float32Array(n*2),r=rect.get(m)===undefined?rect.get('white'):rect.get(m);
    const c=(m.color||new THREE.Color(1,1,1)).clone(),t=tune?tune(m,c):null,ro=t?.r??m.roughness??.6,me=t?.m??m.metalness??0;
    for(let i=0;i<n;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;rm[i*2]=ro;rm[i*2+1]=me;}
    for(let i=0;i<n;i+=3){let u0=0,v0=0;if(U&&r&&r[2]){u0=Math.floor(Math.min(U.getX(i),U.getX(i+1),U.getX(i+2))+1e-4);v0=Math.floor(Math.min(U.getY(i),U.getY(i+1),U.getY(i+2))+1e-4);}
      for(let j=i;j<i+3;j++){if(!r){uv[j*2]=U.getX(j);uv[j*2+1]=U.getY(j);}else if(!U||!r[2]){uv[j*2]=r[0];uv[j*2+1]=r[1];}else{uv[j*2]=r[0]+Math.min(1,Math.max(0,U.getX(j)-u0))*r[2];uv[j*2+1]=r[1]+Math.min(1,Math.max(0,U.getY(j)-v0))*r[3];}}}
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('aRM',new THREE.BufferAttribute(rm,2));return geo;};
  return {mat,dress};}

/* Общие правила вида: резина чёрная матовая, хром не белый, у голого металла есть цвет. */
export function bikeTune(m,c){const n=(m.name||'').toLowerCase();
  if(n==='material.001'){c.setRGB(.60,.61,.63);return {r:1,m:1};}
  if(/caucho|tyre|tire|dunlop|rubber/.test(n)){if(!m.map)c.setRGB(.012,.012,.013);return {r:.86,m:0};}
  const L=lum(c.r,c.g,c.b);
  if(/^(chrome|mirror)/.test(n)){c.setRGB(.56,.57,.59);return {r:.16,m:1};}
  if(/aluminio/.test(n)){c.setRGB(.50,.51,.53);return {r:.24,m:1};}
  if(!m.map&&(m.metalness??0)>.6&&L<.004){c.setRGB(.018,.018,.02);return {r:Math.max(m.roughness??.3,.22),m:.55};}
  return {r:Math.max(m.roughness??.6,.14),m:m.metalness??0};}
