/* ===== Машины (0.50): кузова из tools/car-gen.py =====
   Краска, пластик, хром и салон лежат в одной сетке: цвет в вершинах, шероховатость и металл в uv,
   краска помечена и берёт цвет машины. Стекло прозрачное, салон и водитель видны. */
export const PAINTS=[0xc6c7c5,0x0b0c0e,0x3b3f45,0x8f959b,0x5b1014,0x12233f,0xb9b2a2,0x1e3a2f,0x7a1d12,0x274a63,0xaeb2b4,0x23262b,0x54483a,0x7c3a1e];
export function buildCars8({THREE,lens,wheelNode,pack}){
  const D=window.CARS8;if(!D)return null;const bin=Uint8Array.from(atob(D.b64),c=>c.charCodeAt(0)).buffer;D.b64='';
  const geo=([n,ni,p,nn,c,r,ix],flat)=>{const I=new Uint16Array(bin,ix,ni),P=new Int16Array(bin,p,n*3),N=new Int8Array(bin,nn,n*3),C=new Uint8Array(bin,c,n*4),R=new Uint8Array(bin,r,n*2),m=ni,pos=new Float32Array(m*3),nor=new Float32Array(m*3),col=new Float32Array(m*3),uv=new Float32Array(m*2);
    // без индексов: вмятины и сборка стоянок ждут отдельные треугольники
    for(let k=0;k<m;k++){const i=I[k];for(let a=0;a<3;a++){pos[k*3+a]=P[i*3+a]/8000;nor[k*3+a]=N[i*3+a]/126;const q=C[i*4+a]/255;col[k*3+a]=q*q;}uv[k*2]=R[i*2]/254+(C[i*4+3]?2:0);uv[k*2+1]=R[i*2+1]/254;}
    // нулевая нормаль даёт NaN, а блум разносит его на весь экран: берём нормаль треугольника
    for(let k=0;k<m;k++){const i=k*3;if(Math.hypot(nor[i],nor[i+1],nor[i+2])>.3)continue;const t=(k-k%3)*3,ax=pos[t+3]-pos[t],ay=pos[t+4]-pos[t+1],az=pos[t+5]-pos[t+2],bx=pos[t+6]-pos[t],by=pos[t+7]-pos[t+1],bz=pos[t+8]-pos[t+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z);if(l<1e-9){x=0;y=1;z=0;}else{x/=l;y/=l;z/=l;}nor[i]=x;nor[i+1]=y;nor[i+2]=z;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeBoundingSphere();return g;};
  const mats=new Map();
  function paint(hex){if(mats.has(hex))return mats.get(hex);const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:1.15});m.name='Cars8:body';m.userData.paint={value:new THREE.Color(hex).convertSRGBToLinear()};
    m.onBeforeCompile=sh=>{sh.uniforms.uPaint8=m.userData.paint;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vRM8;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRM8=uv;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRM8;uniform vec3 uPaint8;')
        .replace('#include <color_fragment>','#include <color_fragment>\nfloat pf8=step(1.5,vRM8.x);if(pf8>.5)diffuseColor.rgb*=uPaint8;if(!gl_FrontFacing)diffuseColor.rgb=vec3(.012);')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(vRM8.x-2.*pf8,.06,1.);')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vRM8.y;')
        // лак: у острого угла отражает сильнее, блик от ламп без белых пятен
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.9));{float f8=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);reflectedLight.indirectSpecular*=1.+pf8*1.4*f8;}');};
    m.customProgramCacheKey=()=>'cars8';m.side=THREE.DoubleSide;mats.set(hex,m);return m;}
  const glass=new THREE.MeshStandardMaterial({color:0x0a1012,roughness:.05,metalness:0,transparent:true,opacity:.42,envMapIntensity:1.5,depthWrite:false});glass.name='Cars8:glass';
  glass.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','{float f=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);diffuseColor.a=mix(diffuseColor.a,.92,f);reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.6));outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular;}\n#include <opaque_fragment>');};glass.customProgramCacheKey=()=>'cars8-glass';
  const LW=lens('front'),LR=lens('rear'),plain=paint(0x0b0c0e);
  /* поворотник: у внешнего края фары и фонаря */
  const lampAt=(k,front)=>{const g=geo(k),P=g.attributes.position;let x=0,j=0;for(let i=0;i<P.count;i++)if(P.getX(i)>x){x=P.getX(i);j=i;}return [x+.012,P.getY(j)-.015,P.getZ(j)-front*.03];};
  const out=[];for(const c of D.cars){const tpl=new THREE.Group(),wrap=new THREE.Group();tpl.add(wrap);tpl.name='Cars8:'+c.name;
    const add=(k,m,cast)=>{const o=new THREE.Mesh(geo(c[k]),m);o.name='Cars8:'+k;o.castShadow=cast;o.receiveShadow=true;wrap.add(o);return o;};
    add('body',plain,true);const G=add('glass',glass,false);G.renderOrder=2;add('lw',LW,false);add('lr',LR,false);const dr=add('driver',plain,false);dr.name='FarDriver';
    const wg=geo(c.wheel),wl=wg.clone();{for(const k of ['position','normal']){const A=wl.attributes[k].array;for(let i=0;i<A.length;i+=3)A[i]*=-1;}
      for(const k of ['position','normal','color']){const A=wl.attributes[k].array;for(let i=0;i<A.length;i+=9)for(let a=0;a<3;a++){const t=A[i+3+a];A[i+3+a]=A[i+6+a];A[i+6+a]=t;}}const A=wl.attributes.uv.array;for(let i=0;i<A.length;i+=6)for(let a=0;a<2;a++){const t=A[i+2+a];A[i+2+a]=A[i+4+a];A[i+4+a]=t;}}
    for(const z of c.axles)for(const s of [-1,1]){const w=wheelNode(tpl,new THREE.Vector3(s*c.track,c.rw,z),c.rw);const o=new THREE.Mesh(s>0?wg:wl,plain);o.name='Cars8:wheel';o.castShadow=true;w.children[0].add(o);}
    tpl.updateMatrixWorld(true);if(pack)pack(tpl);
    out.push({tpl,body:wrap,L:c.L,W:c.W,H:c.H,name:c.name,seat:c.seat,weight:c.weight,art:null,v8:true,blinkAt:[lampAt(c.lw,1),lampAt(c.lr,-1)]});}
  /* полиция: чёрный кузов, белые передние двери */
  const pol=out[0].tpl.children[0].children[0].geometry.clone();{const P=pol.attributes.position.array,U=pol.attributes.uv.array,C=pol.attributes.color.array;for(let i=0;i<P.length/3;i++)if(U[i*2]>1.5){const z=P[i*3+2],y=P[i*3+1],w=z<.98&&z>-1.3&&y<.96&&Math.abs(P[i*3])>.6?.58:.012;C[i*3]=C[i*3+1]=C[i*3+2]=w;}}
  return {tpl:out,paint,glass,police:pol,white:()=>paint(0xffffff)};}
