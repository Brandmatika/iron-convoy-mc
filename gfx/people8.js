/* ===== Ступень 8Б · персонажи (0.52) =====
   Без новых моделей: усы и пять форм бороды из той же сетки волос, тканевые банданы, татуировки, морщины,
   щетина, складки и комплекция считаются в шейдере. Борода и длинные волосы качаются цепочкой из трёх точек.
   Лишних вызовов нет: у бороды и волос те же сетки, что были. Бандана заменяет верх волос. */
export const BEARDS=['full','long','goatee','fork','box','stache'];
export function look8(i,R){const h=n=>{const x=Math.sin((i+1)*127.1+n*311.7)*43758.5453;return x-Math.floor(x);},age=h(1);
  const L={beard:R.beard?BEARDS[Math.floor(h(2)*5)]:h(3)<.55?'stache':'',stubble:R.beard?.15:.35+.6*h(4),age:.15+.85*age,build:[-.35,0,.25,.6,1][Math.floor(h(5)*5)],
    ink:R.arms==='skin'?.55+.4*h(6):0,inkSeed:Math.floor(h(7)*4),kerchief:0};
  if(R.bandana&&h(8)<.7||!R.bandana&&h(8)<.18)L.kerchief=[0x7a1512,0x16181c,0x22355c,0x5b2a10][Math.floor(h(9)*4)];return L;}
export function buildPeople8({THREE,wind}){
  /* --- форма бороды: берём треугольники волос по месту на лице и тянем вершины --- */
  const cache=new Map();
  function beard(src,form){if(cache.has(form))return cache.get(form);const g=(src.index?src.toNonIndexed():src.clone()),P=g.attributes.position,n=P.count;
    let y0=9,y1=-9,z1=-9;for(let i=0;i<n;i++){y0=Math.min(y0,P.getY(i));y1=Math.max(y1,P.getY(i));z1=Math.max(z1,P.getZ(i));}
    const H=y1-y0,mouth=y0+H*.52,keep=[];
    for(let t=0;t<n;t+=3){let x=0,y=0,z=0;for(let k=0;k<3;k++){x+=Math.abs(P.getX(t+k))/3;y+=P.getY(t+k)/3;z+=P.getZ(t+k)/3;}
      const front=z>z1-.055,ok=form==='stache'?y>mouth-.004&&y<mouth+.036&&x<.043&&front:form==='goatee'?x<.034&&front&&y<mouth+.036:true;if(ok)keep.push(t,t+1,t+2);}
    const out=new THREE.BufferGeometry();for(const k in g.attributes){const a=g.attributes[k],b=new Float32Array(keep.length*a.itemSize);keep.forEach((v,i)=>{for(let q=0;q<a.itemSize;q++)b[i*a.itemSize+q]=a.getComponent(v,q);});out.setAttribute(k,new THREE.BufferAttribute(b,a.itemSize));}
    const Q=out.attributes.position,sw=new Float32Array(Q.count);
    for(let i=0;i<Q.count;i++){let x=Q.getX(i),y=Q.getY(i),z=Q.getZ(i);const d=Math.max(0,mouth-.012-y),f=Math.min(1,d/(H*.5));
      if(form==='long'){y-=d*1.9;z+=d*.18;x*=1-.38*f;}else if(form==='fork'){y-=d*1.25;x+=Math.sign(x)*d*.35;x*=1-.15*f;z+=d*.12;}
      else if(form==='box'){y-=d*.28;x*=1+.05*f;}else if(form==='goatee'){y-=d*.75;x*=1-.45*f;}else if(form==='stache'){z+=.004;y-=Math.max(0,Math.abs(x)-.02)*.45;}
      Q.setXYZ(i,x,y,z);sw[i]=Math.min(1,Math.max(0,mouth-.02-y)/.16);}
    out.setAttribute('aSw',new THREE.BufferAttribute(sw,1));out.computeBoundingSphere();cache.set(form,out);return out;}
  function longHair(src,neck){const k='hair';if(cache.has(k))return cache.get(k);const g=src.clone(),P=g.attributes.position,s=new Float32Array(P.count);for(let i=0;i<P.count;i++)s[i]=Math.min(1,Math.max(0,neck-P.getY(i))/.2)*(P.getZ(i)<.03?1:.5);g.setAttribute('aSw',new THREE.BufferAttribute(s,1));cache.set(k,g);return g;}
  /* цепочка: три сдвига вниз по пряди, считаются на процессоре, вершины гнёт шейдер */
  function sway(mat){const u={value:[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]};mat.userData.sway=u;const old=mat.onBeforeCompile;
    mat.onBeforeCompile=sh=>{old&&old(sh);sh.uniforms.uSw=u;sh.vertexShader='attribute float aSw;uniform vec3 uSw[3];\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float s=aSw*3.;transformed+=uSw[0]*clamp(s,0.,1.)+(uSw[1]-uSw[0])*clamp(s-1.,0.,1.)+(uSw[2]-uSw[1])*clamp(s-2.,0.,1.);}');};
    mat.customProgramCacheKey=()=>'sway8';return u;}
  const _q=new THREE.Quaternion(),_v=new THREE.Vector3(),_a=new THREE.Vector3();
  /* мир: ускорение головы и встречный воздух -> сдвиги в системе головы */
  function stepSway(S,head,dt,vx,vz,t){if(!S||!S.u.length||dt<=0)return;head.getWorldPosition(_v);if(!S.p)S.p=_v.clone();const ax=(_v.x-S.p.x)/dt,ay=(_v.y-S.p.y)/dt,az=(_v.z-S.p.z)/dt;S.p.copy(_v);
    const v=S.v||(S.v=[ax,ay,az]),k=Math.min(1,dt*12),A=[(ax-v[0])/dt,(ay-v[1])/dt,(az-v[2])/dt];v[0]=ax;v[1]=ay;v[2]=az;
    const sp=Math.hypot(ax,az),w=Math.min(1,sp/26),gust=.6+.4*Math.sin(t*9.1+S.seed)*Math.sin(t*5.3+S.seed*2);
    const tx=-ax/Math.max(1,sp)*w*.11*gust,tz=-az/Math.max(1,sp)*w*.11*gust,ty=w*.035*gust+Math.sin(t*17+S.seed)*w*.008;
    for(let i=0;i<3;i++){const n=S.n[i],L=(i+1)/3,stiff=90/(1+i*.7),damp=9;const g=[tx*L*(1+i*.5)-Math.max(-60,Math.min(60,A[0]))*.0006*L,ty*L-Math.max(-60,Math.min(60,A[1]))*.0006*L,tz*L*(1+i*.5)-Math.max(-60,Math.min(60,A[2]))*.0006*L];
      const up=i?S.n[i-1].x:[0,0,0],h=Math.min(dt,.033);for(let a=0;a<3;a++){const goal=g[a]+up[a]*.35;n.s[a]+=((goal-n.x[a])*stiff-n.s[a]*damp)*h;n.x[a]=Math.max(-.14,Math.min(.14,n.x[a]+n.s[a]*h));}}
    S.ref.getWorldQuaternion(_q).invert();for(let i=0;i<3;i++){_a.fromArray(S.n[i].x).applyQuaternion(_q);for(const u of S.u)u.value[i].copy(_a);}}
  /* --- татуировки: один атлас на всех, рисунок по длине руки и вокруг неё --- */
  const cv=document.createElement('canvas');cv.width=512;cv.height=1024;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,1024);g.strokeStyle=g.fillStyle='#0c1418';g.lineCap='round';g.lineJoin='round';
  /* четыре рукава: тень точками, крупный рисунок, мелкий узор между ними, у запястья глухая лента */
  {let sd=5;const R=()=>(sd=sd*16807%2147483647)/2147483647;const shade=(x,y,r,k)=>{const q=g.createRadialGradient(x,y,r*.15,x,y,r);q.addColorStop(0,'rgba(12,20,24,'+k+')');q.addColorStop(1,'rgba(12,20,24,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
  const rose=(x,y,s)=>{shade(x,y,s*1.5,.65);g.fillStyle='#fff';g.strokeStyle='#0c1418';for(let l=4;l>=1;l--){const n=4+l,r=s*l*.25;for(let k=0;k<n;k++){const a=k/n*6.283+l*.7;g.lineWidth=3.2;g.beginPath();g.ellipse(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.55,r*.42,a,0,7);g.fill();g.stroke();g.save();g.clip();shade(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2,r*.75,.8);g.restore();}}shade(x,y,s*.25,1);for(const a of [.5,2.3,4.4]){const X=x+Math.cos(a)*s*1.25,Y=y+Math.sin(a)*s*1.25;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(a+.8)*s*.5,Y+Math.sin(a+.8)*s*.5,X+Math.cos(a)*s*.8,Y+Math.sin(a)*s*.8);g.quadraticCurveTo(X+Math.cos(a-.8)*s*.5,Y+Math.sin(a-.8)*s*.5,X,Y);g.fillStyle='#26343a';g.fill();g.stroke();}};
  const wheel=(x,y,s)=>{shade(x,y,s*1.5,.6);g.fillStyle='#fff';g.beginPath();g.arc(x,y,s,0,7);g.fill();g.strokeStyle='#0c1418';g.lineWidth=s*.24;g.beginPath();g.arc(x,y,s*.86,0,7);g.stroke();g.lineWidth=3;for(let k=0;k<18;k++){g.beginPath();g.moveTo(x+Math.cos(k*.349)*s*.2,y+Math.sin(k*.349)*s*.2);g.lineTo(x+Math.cos(k*.349+.2)*s*.75,y+Math.sin(k*.349+.2)*s*.75);g.stroke();}shade(x,y,s*.35,1);};
  const flame=(x,y,s,up)=>{g.fillStyle='#0c1418';for(let k=0;k<4;k++){const X=x+k*s*.8,h=s*(1.5+R()*1.3)*up;g.beginPath();g.moveTo(X-s*.6,y);g.bezierCurveTo(X-s*.8,y-h*.5,X+s*.3,y-h*.6,X-s*.05,y-h);g.bezierCurveTo(X+s*.7,y-h*.7,X+s*.1,y-h*.35,X+s*.7,y);g.fill();}};
  const wing=(x,y,s,d)=>{for(let l=0;l<3;l++)for(let k=0;k<7;k++){const a=-.9+k*.2+l*.12,L=s*(1-l*.27);g.fillStyle=l%2?'#fff':'#3a4a50';g.strokeStyle='#0c1418';g.lineWidth=3;g.beginPath();g.ellipse(x+d*Math.cos(a)*L*.55,y+Math.sin(a)*L*.55,L*.5,s*.075,d>0?a:-a+3.1416,0,7);g.fill();g.stroke();}};
  const skullT=(x,y,s)=>{shade(x,y,s*1.7,.75);g.fillStyle='#fff';g.strokeStyle='#0c1418';g.lineWidth=4;g.beginPath();g.arc(x,y,s,2.6,6.8);g.lineTo(x+s*.45,y+s*1.1);g.lineTo(x-s*.45,y+s*1.1);g.closePath();g.fill();g.stroke();g.fillStyle='#0c1418';for(const d of [-1,1]){g.beginPath();g.ellipse(x+d*s*.38,y+s*.1,s*.27,s*.30,d*.3,0,7);g.fill();}g.beginPath();g.moveTo(x,y+s*.35);g.lineTo(x-s*.12,y+s*.62);g.lineTo(x+s*.12,y+s*.62);g.fill();for(let k=-2;k<3;k++)g.fillRect(x+k*s*.16-1.5,y+s*.78,3,s*.32);};
  for(let r=0;r<4;r++){g.save();g.translate(0,r*256);g.beginPath();g.rect(0,0,512,256);g.clip();for(let k=0;k<26;k++)shade(R()*512,R()*256,28+R()*50,.42);
    g.strokeStyle='#22323a';g.lineWidth=3;for(let k=0;k<34;k++){const x=R()*512,y=R()*256,s=8+R()*16;g.beginPath();for(let a=0;a<9;a+=.4)g.lineTo(x+Math.cos(a)*s*a*.11,y+Math.sin(a)*s*a*.11);g.stroke();}
    if(r===0){skullT(120,100,48);wheel(370,110,58);flame(210,256,30,1);rose(250,70,40);}else if(r===1){rose(110,90,62);rose(370,140,66);rose(240,190,44);wing(250,60,90,1);}else if(r===2){wing(256,110,150,1);wing(256,110,150,-1);wheel(256,115,44);rose(60,190,42);rose(450,190,42);}else{wheel(120,120,70);skullT(360,95,50);flame(20,256,26,1);flame(300,256,28,1);}
    g.fillStyle='#0c1418';g.fillRect(0,0,512,14);for(let x=0;x<512;x+=26){g.beginPath();g.moveTo(x,14);g.lineTo(x+13,30);g.lineTo(x+26,14);g.fill();}g.restore();}}
  const INK=new THREE.CanvasTexture(cv);INK.wrapS=THREE.RepeatWrapping;INK.anisotropy=4;
  /* --- тело и одежда: комплекция, лицо, кожа, складки --- */
  function skin(mat,L,hair){const U={uH8:{value:L.under===undefined?new THREE.Color(hair).multiplyScalar(.55):new THREE.Color(hair).convertSRGBToLinear().multiplyScalar(.75)},uB8:{value:L.build},uF8:{value:new THREE.Vector4(L.age,L.stubble,L.ink,L.inkSeed)},uI8:{value:INK},uX8:{value:new THREE.Vector4(L.paint??1,L.under??0,L.red??.5,L.mark??0)},uT8:{value:new THREE.Color(L.tone??0xffffff)}},old=mat.onBeforeCompile,ck=mat.customProgramCacheKey();
    mat.onBeforeCompile=sh=>{old(sh);Object.assign(sh.uniforms,U);
      sh.vertexShader='uniform float uB8;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
{float y=position.y,fr=smoothstep(-.06,.09,position.z),b=exp(-pow((y-1.12)/.14,2.)),c=exp(-pow((y-1.36)/.13,2.)),lim=smoothstep(.2,.3,abs(position.x));
 float d=max(uB8,0.)*(b*.074*fr+c*.016*fr+.010*smoothstep(1.02,.6,y)*(1.-smoothstep(.5,.25,y)))+min(uB8,0.)*(b*.030+c*.014)*fr;
 d*=mix(1.,.35,lim);d+=lim*uB8*.007*step(1.3,y);transformed+=vec3(normal.x,normal.y*.25,normal.z)*d;}`);
      sh.fragmentShader='uniform vec4 uF8,uX8;uniform vec3 uH8,uT8;uniform sampler2D uI8;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
#if defined( USE_COLOR_ALPHA )
if(vColor.a<.5){vec3 q=vOP;float ax=abs(q.x);
 // кожа: спокойнее цвет, пятна, поры, обветренные нос и скулы
 float lm=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(lm),diffuseColor.rgb,.80)*uT8;float mt=vn3(q*vec3(38.))*.6+vn3(q*120.)*.4;diffuseColor.rgb*=.90+.18*mt;diffuseColor.rgb*=1.-.10*step(.72,vn3(q*760.))*step(1.5,q.y);
 float rd=(exp(-pow(ax/.017,2.)-pow((q.y-1.660)/.016,2.))+.7*exp(-pow((ax-.047)/.02,2.)-pow((q.y-1.662)/.016,2.)))*smoothstep(.05,.08,q.z)*uX8.z;diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.80,.76),clamp(rd,0.,1.));
 float sk=exp(-pow((ax-.032)/.020,2.)-pow((q.y-1.683)/.009,2.))*smoothstep(.05,.08,q.z);diffuseColor.rgb*=1.-sk*(.12+.25*uF8.x);
 if(uX8.w>.5&&q.z>.05){float sc=smoothstep(.0016,.0004,abs((q.x-.046)-(q.y-1.69)*.32))*smoothstep(.034,.028,abs(q.y-1.69));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.02,1.0)+.03,sc);}
 // корни волос: под прядями не лысина
 float hl=1.672+.082*smoothstep(-.07,.08,q.z)-.016*smoothstep(.025,.071,ax)+.004*sin(q.x*240.);diffuseColor.rgb=mix(diffuseColor.rgb,uH8*(.8+.5*vn3(q*vec3(420.,60.,120.))),smoothstep(hl,hl+.012,q.y)*step(1.5,q.y)*.9*uX8.x);
 // подшёрсток бороды: под прядями тёмная кожа
 {float tp=1.634+.050*smoothstep(.035,.078,ax);float bm=smoothstep(tp+.006,tp-.006,q.y)*smoothstep(1.545,1.565,q.y)*smoothstep(-.035,-.015,q.z)*(1.-step(ax,.026)*smoothstep(1.610,1.614,q.y)*(1.-smoothstep(1.636,1.640,q.y)));bm=max(bm,step(ax,.034)*smoothstep(1.638,1.641,q.y)*smoothstep(1.655,1.651,q.y)*step(.05,q.z));diffuseColor.rgb=mix(diffuseColor.rgb,uH8*(.55+.6*vn3(q*vec3(500.,90.,200.))),bm*uX8.y);}
 // щетина: низ лица и шея, морщины: лоб, углы глаз, складки у рта
 float face=smoothstep(.02,.055,q.z)*step(1.5,q.y)*step(ax,.12);
 float low=smoothstep(1.672,1.645,q.y)*smoothstep(1.54,1.575,q.y)*(1.-smoothstep(.0,.012,.020-ax)*smoothstep(1.612,1.618,q.y)*(1.-smoothstep(1.634,1.640,q.y)));
 diffuseColor.rgb*=1.-face*low*uF8.y*(.22+.34*step(.45,vn3(q*900.)));
 float fw=smoothstep(1.738,1.750,q.y)*(1.-smoothstep(1.782,1.796,q.y))*smoothstep(.062,.03,ax),ln=pow(.5+.5*sin(q.y*560.+sin(q.x*46.)*1.1),7.);
 float eye=smoothstep(.052,.060,ax)*(1.-smoothstep(.074,.082,ax))*smoothstep(.024,.010,abs(q.y-1.697)),cl=pow(.5+.5*sin((q.y-1.697)*760.*(1.+ax*4.)),6.);
 float nl=smoothstep(.0045,.0012,abs(ax-(.021+(1.672-q.y)*.34)))*step(1.622,q.y)*step(q.y,1.672);
 diffuseColor.rgb*=1.-face*uF8.x*(.30*fw*ln+.30*eye*cl+.34*nl);
 diffuseColor.r*=1.+face*.06*smoothstep(.03,.0,abs(q.y-1.665))*step(ax,.06);
 // рисунок на руке
 float arm=smoothstep(.30,.33,ax)*(1.-smoothstep(.60,.63,ax));if(uF8.z>.01&&arm>0.){float a=atan(q.y-1.444,q.z)/6.2832+.5;vec2 uv=vec2(a*2.+step(0.,q.x)*.37,(3.-mod(uF8.w+step(0.,q.x),4.)+clamp((ax-.30)/.33,.02,.98))*.25);
  float ink=1.-texture2D(uI8,uv).r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.16,.24,.27),ink*arm*uF8.z);}
 // татуировка на шее
 if(uF8.z>.94&&q.y>1.50&&q.y<1.575&&q.z<.02){float a=atan(q.x,q.z)*1.3;float k=1.-texture2D(uI8,vec2(a,(q.y-1.50)/.075*.25)).r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.18,.24,.27),k*.7);}}
#endif
#include <roughnessmap_fragment>`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
#if defined( USE_COLOR_ALPHA )
if(vColor.a>.5){// складки: локоть, колено, низ живота, спина
 vec3 q=vOP;float ax=abs(q.x),far=clamp(length(fwidth(q))*60.,0.,1.);float el=exp(-pow((ax-.42)/.07,2.))*step(1.3,q.y),kn=exp(-pow((q.y-.50)/.09,2.))+.7*exp(-pow((q.y-.92)/.05,2.)),wa=exp(-pow((q.y-1.13)/.06,2.))*step(ax,.24);
 float w=clamp(el+kn+wa+.18,0.,1.);float n=vn3(vec3(q.x*(16.+30.*el),q.y*(kn>.1?46.:22.),q.z*18.)+3.)*2.-1.;float hgt=n*w*.0065*(1.-far);
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(hgt)*r1+dFdy(hgt)*r2);normal=normalize(abs(dt)*normal-gr);}
#endif`);};mat.customProgramCacheKey=()=>ck+'|p8v';mat.needsUpdate=true;}
  /* --- бандана: ткань по форме головы, узел и два хвоста сзади --- */
  const kM=new Map();let kG=null;
  function kerchief(body,region,hex){if(!kG){const P=body.attributes.position,N=body.attributes.normal,I=body.index,ids=new Map(),pos=[],ix=[],sw=[],rim=(z)=>1.700+.043*Math.max(0,Math.min(1,(z+.09)/.19));
      for(let i=0;i<I.count;i+=3){const t=[I.getX(i),I.getX(i+1),I.getX(i+2)];if(t.some(k=>region[k]!==0||P.getY(k)<rim(P.getZ(k))-.006))continue;for(const k of t){if(!ids.has(k)){ids.set(k,pos.length/3);const y=P.getY(k),e=Math.max(0,1-(y-rim(P.getZ(k)))/.02),f=.0145+.003*Math.sin(P.getX(k)*90+P.getZ(k)*60+y*40)+e*.003;pos.push(P.getX(k)+N.getX(k)*f,y+N.getY(k)*f,P.getZ(k)+N.getZ(k)*f);sw.push(0);}ix.push(ids.get(k));}}
      const zb=Math.min(...pos.filter((_,i)=>i%3===2)),b=pos.length/3,kn=new THREE.SphereGeometry(.017,8,6);kn.scale(1.3,.9,.9);kn.translate(0,1.700,zb-.008);const kp=kn.attributes.position;for(let i=0;i<kp.count;i++){pos.push(kp.getX(i),kp.getY(i),kp.getZ(i));sw.push(0);}for(let i=0;i<kn.index.count;i++)ix.push(b+kn.index.getX(i));
      for(const s of [-1,1]){const o=pos.length/3;for(let r=0;r<=6;r++){const u=r/6,w=.011+.012*Math.sin(u*2.4);for(const e of [-1,1]){pos.push(s*(.006+u*.034)+e*w,1.698-u*.135,zb-.012-u*.012+Math.sin(u*7+s)*.005);sw.push(u);}}for(let r=0;r<6;r++){const a=o+r*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}
      kG=new THREE.BufferGeometry();kG.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));kG.setAttribute('aSw',new THREE.Float32BufferAttribute(sw,1));kG.setIndex(ix);kG.computeVertexNormals();}
    const m=new THREE.MeshStandardMaterial({color:new THREE.Color(hex).convertSRGBToLinear(),roughness:.92,metalness:0,side:THREE.DoubleSide,envMapIntensity:.3});m.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vK8;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK8=position;');
      sh.fragmentShader='varying vec3 vK8;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec2 c=vec2(atan(vK8.x,vK8.z)*4.5,vK8.y*46.),f=fract(c)-.5;float r=length(f),fd=1.-clamp(length(fwidth(c))*1.6,0.,1.);float p=smoothstep(.05,.02,abs(r-.30+.05*sin(atan(f.y,f.x)*6.)))+smoothstep(.10,.07,r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62),clamp(p,0.,1.)*.75*fd);}`);};
    const u=sway(m);m.customProgramCacheKey=()=>'kerchief8';return {mesh:new THREE.Mesh(kG,m),u};}
  function longCap(hairMesh,rim){/* волосы под банданой не торчат сквозь ткань */const old=hairMesh.material.onBeforeCompile;hairMesh.material.onBeforeCompile=sh=>{old&&old(sh);sh.vertexShader='varying float vH8;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH8=position.y-.16*position.z;');sh.fragmentShader='varying float vH8;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vH8>'+rim.toFixed(3)+')discard;');};const k=hairMesh.material.customProgramCacheKey;hairMesh.material.customProgramCacheKey=()=>'cap8'+(hairMesh.material.userData.sway?'s':'');}
  return {beard,longHair,sway,stepSway,skin,kerchief,longCap,INK,
    chain:(u,ref,seed)=>({u,ref,seed,n:[0,1,2].map(()=>({x:[0,0,0],s:[0,0,0]}))})};}
/* --- прохожие: услышал, испугался, побежал. Страх переходит к соседям --- */
export function hearPanic(peds,x,z,R,now){for(const d of peds){if(!d.r||d.down)continue;const k=Math.hypot(d.x-x,d.r.h-z);if(k>R)continue;const f=1-k/R*.6;if(f>(d.fear||0)){d.fear=f;d.fearX=x;d.fearZ=z;d.hearAt=now+.12+k*.006;}}}
export function pedMind(d,peds,now,dt,rnd=Math.random){
  d.fear=Math.max(0,(d.fear||0)-dt*.06);
  if(d.fear>.2){if(!d.flee){if(now<d.hearAt)return d.act8;d.flee=true;d.startAt=now;d.act8='look';d.talkTo=null;}
    if(d.act8==='look'&&now-d.startAt>.28+.3*(1-d.fear)){d.act8='run';const away=Math.sign(d.x-d.fearX)||1;d.v=away*Math.abs(d.v);
      for(const o of peds)if(o!==d&&o.r&&!o.down&&!(o.fear>.25)&&Math.hypot(o.x-d.x,o.r.h-d.r.h)<11){o.fear=d.fear*.8;o.fearX=d.fearX;o.fearZ=d.fearZ;o.hearAt=now+.25;}}
    return d.act8;}
  if(d.flee){d.flee=false;d.act8='walk';d.mindT=4+rnd()*6;}
  if(d.act8==='talk'){const o=d.talkTo;if(!o||!o.r||o.down||o.flee||o.talkTo!==d||now>d.talkEnd){d.act8='walk';d.talkTo=null;d.mindT=8+rnd()*10;}return d.act8;}
  if(d.act8==='phone'){if(now>d.talkEnd){d.act8='walk';d.mindT=10+rnd()*12;}return d.act8;}
  d.act8='walk';d.mindT=(d.mindT??2+rnd()*6)-dt;if(d.mindT>0)return 'walk';d.mindT=1;
  for(const o of peds)if(o!==d&&o.r&&o.act8==='walk'&&!o.flee&&!o.down&&o.r===d.r&&Math.abs(o.x-d.x)<2.4&&Math.abs(o.x-d.x)>.7){d.talkTo=o;o.talkTo=d;d.act8=o.act8='talk';d.talkEnd=o.talkEnd=now+9+rnd()*10;return 'talk';}
  if(rnd()<.18){d.act8='phone';d.talkEnd=now+7+rnd()*8;}return d.act8;}
