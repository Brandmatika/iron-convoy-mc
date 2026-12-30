/* ===== Природа (0.45): склоны, лес, трава, дальние хребты =====
   Склоны: трава, осыпь и скала смешиваются по крутизне и по расстоянию до дороги, скала — с трёх сторон.
   Лес: до 55 м настоящие деревья, дальше карточки, снятые с тех же деревьев с восьми сторон, одним вызовом.
   Трава: кустики из двух плоскостей вдоль дороги, кусками, далёкие куски не рисуются.
   Высоты для физики здесь не меняются: рельеф добавлен только там, куда нельзя доехать. */
const NOISE=`
float n6h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n6n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n6h(i),n6h(i+vec2(1,0)),f.x),mix(n6h(i+vec2(0,1)),n6h(i+1.),f.x),f.y);}
float n6f(vec2 p){return n6n(p)*.5+n6n(p*2.13+7.)*.27+n6n(p*4.4+3.)*.15+n6n(p*9.1)*.08;}`;
const hash=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export const vnoise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
/* гребни с промоинами: чем выше, тем острее */
export const crag=(x,z)=>{let s=0,a=.5,f=1,w=1;for(let o=0;o<5;o++){let n=1-Math.abs(vnoise(x*f+o*17.3,z*f-o*9.1)*2-1);n*=n*w;w=Math.min(1,n*1.8);s+=n*a;a*=.5;f*=2.07;}return s;};
const ease=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);};

export function buildNature6(ctx){
  const {THREE,renderer,scene,camera,ltex,time,sun}=ctx;
  const flat=new THREE.DataTexture(new Uint8Array([90,96,60,255]),1,1),flatN=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);flat.needsUpdate=flatN.needsUpdate=true;
  const TU={uGd:{value:flat},uGn:{value:flatN},uCd:{value:flat},uCn:{value:flatN},uRd:{value:flat},uRn:{value:flatN},uSnow:{value:1e4}};
  let asked=false;const ask=()=>{if(asked)return;asked=true;for(const [u,n,s] of [['uGd','leafy_grass_diff',1],['uGn','leafy_grass_nor'],['uCd','marble_cliff_05_diff',1],['uCn','marble_cliff_05_nor'],['uRd','rocks_ground_02_diff',1],['uRn','rocks_ground_02_nor']])ltex(n,t=>{if(t)TU[u].value=t;},!!s);};
  /* --- материал земли --- */
  function land(road=true){ask();const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,envMapIntensity:.55});m.name='Nature6:land'+(road?'':'-plain');
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,TU);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+(road?'attribute float aRoad;':'')+'varying vec3 vN6P,vN6N;varying float vN6R;')
        .replace('#include <project_vertex>','#include <project_vertex>\nvN6P=(modelMatrix*vec4(transformed,1.)).xyz;vN6N=normalize(mat3(modelMatrix)*normal);vN6R='+(road?'aRoad':'30.')+';');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vN6P,vN6N;varying float vN6R;uniform sampler2D uGd,uGn,uCd,uCn,uRd,uRn;uniform float uSnow;vec3 n6W;'+NOISE)
        .replace('#include <map_fragment>',`
 vec3 N=normalize(vN6N),P=vN6P;float big=n6f(P.xz*.021),mid=n6f(P.xz*.13+5.),far=smoothstep(30.,150.,distance(P,cameraPosition));
 float up=N.y+(mid-.5)*.20;float rock=1.-smoothstep(.70,.84,up);
 float edge=1.-smoothstep(1.5,5.5,vN6R+(mid-.5)*3.5);                         // обочина: щебень и земля
 float scree=clamp(max(edge,smoothstep(.80,.90,up)*0.+(1.-smoothstep(.80,.93,up))*(1.-rock)*.85),0.,1.);
 // трава: два масштаба, чтобы не было видно повтора
 vec3 g=mix(texture2D(uGd,P.xz*.31).rgb,texture2D(uGd,P.xz*.047+.37).rgb,.45+.4*far);
 g*=mix(vec3(.27,.39,.16),vec3(.44,.45,.22),smoothstep(.34,.74,big))*mix(.66,1.2,mid);
 vec3 r=mix(texture2D(uRd,P.xz*.24).rgb,texture2D(uRd,P.xz*.052).rgb,.35+.4*far)*mix(.44,.66,big);
 vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;
 #define TRI(T,s) (texture2D(T,P.zy*s).rgb*w.x+texture2D(T,P.xz*s).rgb*w.y+texture2D(T,P.xy*s).rgb*w.z)
 vec3 k=vec3(.5);if(rock>.01){k=mix(TRI(uCd,.085),TRI(uCd,.019),.5+.2*far)*mix(vec3(.30,.31,.33),vec3(.50,.46,.41),big);
  k*=.72+.5*n6n(vec2(P.y*.55+mid*5.,big*9.));k=mix(k,k*vec3(.62,.78,.45),(1.-smoothstep(.45,.75,1.-N.y+mid*.3))*.6);}
 n6W=vec3(1.-scree,scree,rock);
 vec3 col=mix(mix(g,r,scree),k,rock);
 float sn=smoothstep(uSnow,uSnow+26.,P.y+(big-.5)*40.)*smoothstep(.52,.74,N.y+(mid-.5)*.2);col=mix(col,vec3(.74,.79,.86),sn);
 col*=mix(1.,.80+.4*mid,.7);diffuseColor.rgb=col;`)
        .replace('#include <normal_fragment_maps>',`
 {vec3 N=normalize(vN6N),P=vN6P;vec2 a=(texture2D(uGn,P.xz*.31).xy*2.-1.)*n6W.x+(texture2D(uRn,P.xz*.24).xy*2.-1.)*n6W.y*1.1;a*=1.-n6W.z;vec3 q=N+vec3(a.x,0.,-a.y)*.75;
 if(n6W.z>.01){vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;vec2 x=texture2D(uCn,P.zy*.085).xy*2.-1.,y=texture2D(uCn,P.xz*.085).xy*2.-1.,z=texture2D(uCn,P.xy*.085).xy*2.-1.;
  q+=(vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z)*n6W.z*1.25;}
 normal=normalize((viewMatrix*vec4(normalize(q),0.)).xyz);}`);};
    m.customProgramCacheKey=()=>'nature6-land'+(road?1:0);return m;}

  /* --- сетка перевала: по высотам игры, а дальше 20 м от дороги — с гребнями --- */
  function pass({axisX,ridge,len,group}){
    const off=[0,2.6,5.2,6.4,8,10,12.5,15.5,19,23,28,34,41,49,58,68,79,91,104,118,133,149,166,184,203,223,245,270,300,340],U=[...off.slice(1).reverse().map(v=>-v),...off];
    const height=(x,z)=>{const u=x-axisX(z),d=Math.abs(u),k=ease(d,20,105);let y=ridge(x,z);if(k>0){y+=k*(crag(x*.0125+3,z*.0125)*62-17)+ease(d,24,60)*(vnoise(x*.11,z*.11)-.5)*5;
      const e=1-ease(z,-150,-20)*(1-ease(z,len+20,len+150));if(e>0)y+=e*k*22;}return y;};
    const mat=land(true),step=3,seg=32,z0=-216,z1=len+216;
    for(let a=z0;a<z1;a+=step*seg){const mx=U.length,n=seg+1,pos=new Float32Array(n*mx*3),nor=new Float32Array(n*mx*3),rd=new Float32Array(n*mx),ix=[];
      for(let i=0;i<n;i++){const z=a+i*step,X=axisX(z);for(let j=0;j<mx;j++){const v=i*mx+j,x=X+U[j],h=height(x,z),e=Math.max(1.2,Math.abs(U[j])*.03);
          pos.set([x,h-.046,z],v*3);const dx=height(x+e,z)-height(x-e,z),dz=height(x,z+e)-height(x,z-e),l=Math.hypot(dx,2*e,dz);nor.set([-dx/l,2*e/l,-dz/l],v*3);rd[v]=Math.max(0,Math.abs(U[j])-5.2);
          if(i&&j)ix.push(v,v-mx,v-1,v-1,v-mx,v-mx-1);}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('aRoad',new THREE.BufferAttribute(rd,1));g.setIndex(ix);
      const o=new THREE.Mesh(g,mat);o.name='Nature6:slope';o.receiveShadow=true;group.add(o);}
    return height;}

  /* --- дальние хребты: едут за камерой, поэтому никогда не приближаются --- */
  const RU={uHaze:{value:new THREE.Color()},uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uAmb:{value:new THREE.Color()}};
  let range=null;
  function ridges(snow=true){const N=220,M=9,pos=[],ix=[],nor=[];const R=r=>430+r*46;
    const H=(a,r)=>{const x=Math.cos(a)*(3+r*.16),z=Math.sin(a)*(3+r*.16);return -40+ease(r,0,4.5)*(crag(x*1.15+11,z*1.15+4)*235+24)+ease(r,4,8)*30;};
    for(let i=0;i<=N;i++)for(let j=0;j<M;j++){const a=i/N*Math.PI*2,r=R(j),y=H(a%(Math.PI*2),j);pos.push(Math.cos(a)*r,y,Math.sin(a)*r);
      const e=.012,ha=(H(a+e,j)-H(a-e,j))/(2*e*r),hr=(H(a,j+.3)-H(a,j-.3))/(.6*46),nx=-hr*Math.cos(a)+ha*Math.sin(a),nz=-hr*Math.sin(a)-ha*Math.cos(a),l=Math.hypot(nx,1,nz);nor.push(nx/l,1/l,nz/l);
      if(i&&j){const v=i*M+j;ix.push(v,v-1,v-M,v-1,v-M-1,v-M);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(ix);
    range=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:false,depthWrite:false,uniforms:RU,
      vertexShader:'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 uHaze,uSunD,uSunC,uAmb;varying vec3 vP,vN;'+NOISE+`void main(){vec2 q=vP.xz*.03+vP.y*.02;float n=n6f(q),m=n6f(vP.xz*.11+vP.y*.09);vec3 N=normalize(vN+vec3(m-.5,0.,n-.5)*.9);
        float rock=1.-smoothstep(.45,.75,N.y+(n-.5)*.3);vec3 c=mix(vec3(.045,.075,.035),vec3(.17,.165,.165)*(.6+.8*m),max(rock,smoothstep(70.,120.,vP.y+n*40.)));
        c=mix(c,vec3(.70,.76,.86),${snow?'smoothstep(104.,136.,vP.y+(n-.5)*70.)*smoothstep(.34,.62,N.y+(m-.5)*.3)':'0.'});
        c=c*(uAmb+uSunC*max(dot(N,uSunD),0.));float d=length(vP.xz),h=1.-exp(-(d-250.)*.0021);h=mix(h,1.,1.-smoothstep(-20.,55.,vP.y));gl_FragColor=vec4(mix(c,uHaze,clamp(h,0.,1.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`}));
    range.name='Nature6:ridges';range.frustumCulled=false;range.renderOrder=-900;scene.add(range);return range;}

  /* --- лес --- */
  const VIEWS=8,CW=160,CH=288;let forest=null;
  function bake(TREEM,kinds){const K=kinds.length,W=VIEWS*CW,Hh=K*CH,mk=()=>new THREE.WebGLRenderTarget(W,Hh,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
    const A=mk(),N=mk(),sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,0,.1,60),size=[];
    const old={t:renderer.getRenderTarget(),tm:renderer.toneMapping,ac:renderer.autoClear,c:renderer.getClearColor(new THREE.Color()),a:renderer.getClearAlpha(),s:renderer.shadowMap.autoUpdate};
    renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;
    const mats=(p,nor)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:p.mt.map},tint:{value:new THREE.Color(p.leaf&&!p.t8?0x7f9a58:0xffffff)},ct:{value:p.mt.alphaTest||0},vc:{value:p.geo.attributes.color?1:0}},
      vertexShader:(p.geo.attributes.color?'attribute vec3 color;':'const vec3 color=vec3(1.);')+'varying vec2 vU;varying vec3 vN,vC;void main(){vU=uv;vN=normal;vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D map;uniform vec3 tint;uniform float ct;varying vec2 vU;varying vec3 vN,vC;void main(){vec4 t=texture2D(map,vU);t.a*=1.35;if(t.a<ct)discard;gl_FragColor='+(nor?'vec4(normalize(vN)*.5+.5,1.)':'vec4(sqrt(t.rgb*vC*tint),1.)')+';}'});
    for(const [rt,nor] of [[A,0],[N,1]]){renderer.setRenderTarget(rt);renderer.setClearColor(nor?0x80ff80:0x3c4a2c,0);rt.scissorTest=false;rt.viewport.set(0,0,W,Hh);renderer.clear();
      kinds.forEach((k,i)=>{const G=new THREE.Group();let R=0,H=0;for(const p of TREEM[k]){const g=p.geo;g.computeBoundingBox();const b=g.boundingBox;R=Math.max(R,Math.hypot(Math.max(-b.min.x,b.max.x),Math.max(-b.min.z,b.max.z)));H=Math.max(H,b.max.y);const o=new THREE.Mesh(g,mats(p,nor));o.frustumCulled=false;G.add(o);}
        sc.clear();sc.add(G);R*=.92;size[i]=[R*2,H*1.02];cam.left=-R;cam.right=R;cam.top=H*1.02;cam.bottom=0;cam.updateProjectionMatrix();
        for(let v=0;v<VIEWS;v++){const a=v/VIEWS*Math.PI*2;cam.position.set(Math.sin(a)*30,0,Math.cos(a)*30);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);
          rt.viewport.set(v*CW+1,i*CH+1,CW-2,CH-2);rt.scissor.set(v*CW+1,i*CH+1,CW-2,CH-2);rt.scissorTest=true;renderer.setRenderTarget(rt);renderer.render(sc,cam);}
        G.children.forEach(o=>o.material.dispose());});
      rt.scissorTest=false;rt.viewport.set(0,0,W,Hh);}
    renderer.setRenderTarget(old.t);renderer.toneMapping=old.tm;renderer.autoClear=old.ac;renderer.setClearColor(old.c,old.a);renderer.shadowMap.autoUpdate=old.s;
    return {A,N,size};}
  const TA=new THREE.Color(.84,.96,.88),TB=new THREE.Color(1.20,1.04,.78); // оттенок дерева: от холодной ели к тёплой
  /* spots: {x,y,z,s,k} */
  function plant(TREEM,spots,near=52){
    if(forest){scene.remove(forest.group);forest=null;}
    const kinds=[...new Set(spots.map(t=>t.k))].filter(k=>TREEM[k]);spots=spots.filter(t=>TREEM[t.k]);if(!spots.length)return;
    const T8=!!TREEM[kinds[0]][0].t8;
    const B=bake(TREEM,kinds),n=spots.length,p=new Float32Array(n*4),q=new Float32Array(n*4),w=new Float32Array(n*2),group=new THREE.Group();group.name='Nature6:forest';
    const cells=new Map();spots.forEach((t,i)=>{const k=kinds.indexOf(t.k);t.r=hash(i*7,i*3+1)*6.283;t.c=.78+.42*hash(i,91);t.hue=hash(i,17);p.set([t.x,t.y,t.z,t.s],i*4);q.set([t.r,k,t.c,t.hue],i*4);w.set(B.size[k],i*2);
      const key=Math.floor(t.x/24)+','+Math.floor(t.z/24);let c=cells.get(key);if(!c)cells.set(key,c=[]);c.push(t);});
    const g=new THREE.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0]),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),3));
    g.setAttribute('aP',new THREE.InstancedBufferAttribute(p,4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(q,4));g.setAttribute('aW',new THREE.InstancedBufferAttribute(w,2));g.instanceCount=n;
    const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});const U={uA:{value:B.A.texture},uB:{value:B.N.texture},uK:{value:kinds.length},uNear:{value:near},uTa:{value:T8?TA:new THREE.Color(.62,.78,.62)},uTb:{value:T8?TB:new THREE.Color(.98,.84,.52)},uSunD:RU.uSunD,uSunC:RU.uSunC};
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aP,aQ;attribute vec2 aW;uniform float uK,uNear;varying vec2 vAU;varying vec3 vI;varying float vRot;')
        .replace('#include <begin_vertex>',`vec3 toC=cameraPosition-aP.xyz;float dC=length(toC.xz);vec2 f=toC.xz/max(dC,.01);vec3 rt=vec3(f.y,0.,-f.x);
 vec3 transformed=aP.xyz+rt*position.x*aW.x*aP.w+vec3(0.,position.y*aW.y*aP.w,0.);
 float an=atan(f.x,f.y)-aQ.x,vw=mod(floor(an/6.2831853*${VIEWS}.+.5),${VIEWS}.);vRot=aQ.x;
 vAU=vec2((vw+clamp(position.x+.5,.012,.988))/${VIEWS}.,(aQ.y+clamp(position.y,.008,.992))/uK);vI=vec3(aQ.z,aQ.w,smoothstep(uNear-2.,uNear+2.,dC));if(dC<uNear-2.)transformed=vec3(0.,-1e4,0.);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uA,uB;uniform vec3 uSunD,uSunC,uTa,uTb;varying vec2 vAU;varying vec3 vI;varying float vRot;vec4 fA;'+NOISE)
        .replace('#include <map_fragment>',`fA=texture2D(uA,vAU);if(fA.a<.38||n6h(gl_FragCoord.xy)>vI.z)discard;
 vec3 tc=fA.rgb*fA.rgb/max(fA.a*fA.a,.3);tc*=vI.x*mix(uTa,uTb,vI.y*vI.y);diffuseColor.rgb=tc;`)
        .replace('#include <normal_fragment_begin>',`vec3 nn=texture2D(uB,vAU).xyz*2.-1.;float cr=cos(vRot),sr=sin(vRot);nn=normalize(vec3(cr*nn.x+sr*nn.z,nn.y+.25,-sr*nn.x+cr*nn.z));vec3 normal=normalize((viewMatrix*vec4(nn,0.)).xyz),nonPerturbedNormal=normal;float faceDirection=1.;`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {vec3 V=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*pow(max(dot(V,uSunD),0.),5.)*.35;}`);
      if(!/vViewPosition/.test(sh.vertexShader)||!sh.fragmentShader.includes('varying vec3 vViewPosition'))sh.fragmentShader=sh.fragmentShader;};
    m.customProgramCacheKey=()=>'nature6-forest';
    const far=new THREE.Mesh(g,m);far.name='Nature6:far-trees';far.frustumCulled=false;group.add(far);
    const CAP=190,near3=kinds.map(k=>TREEM[k].map(pt=>{const im=new THREE.InstancedMesh(pt.geo,pt.mt,CAP);im.count=0;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=!pt.leaf;im.name='Nature6:near-tree';im.userData.leaf=pt.leaf;im.userData.t8=pt.t8;im.setColorAt(0,new THREE.Color(1,1,1));group.add(im);return im;}));
    scene.add(group);forest={group,cells,kinds,near3,near,lx:1e9,lz:1e9,n};}
  const o=new THREE.Object3D(),c=new THREE.Color();
  function nearTrees(){const F=forest,p=camera.position;if(!F||Math.hypot(p.x-F.lx,p.z-F.lz)<1.5)return;F.lx=p.x;F.lz=p.z;const R=F.near+3,R2=R*R,cnt=F.kinds.map(()=>0),i0=Math.floor((p.x-R)/24),i1=Math.floor((p.x+R)/24),j0=Math.floor((p.z-R)/24),j1=Math.floor((p.z+R)/24);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=F.cells.get(i+','+j);if(!l)continue;for(const t of l){const d=(t.x-p.x)**2+(t.z-p.z)**2;if(d>R2||d<4)continue;const k=F.kinds.indexOf(t.k),a=F.near3[k],n=cnt[k];if(n>=190)continue;cnt[k]++;
          o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.r,0);o.scale.setScalar(t.s);o.updateMatrix();for(const im of a){im.setMatrixAt(n,o.matrix);if(im.userData.leaf&&im.userData.t8)c.copy(TA).lerp(TB,t.hue*t.hue).multiplyScalar(t.c);else if(im.userData.leaf)c.setHSL(.262-.05*t.hue*t.hue,.34,.27*t.c);else c.setRGB(1,1,1);im.setColorAt(n,c);}}}
    F.near3.forEach((a,k)=>a.forEach(im=>{im.count=cnt[k];im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;}));}

  /* --- трава у дороги --- */
  const chunks=[];
  function grass(tufts,size=46){
    const cn=document.createElement('canvas');cn.width=128;cn.height=96;const x=cn.getContext('2d');let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
    if(x){x.clearRect(0,0,128,96);for(let i=0;i<34;i++){const bx=64+(rn()+rn()-1)*50,h=(30+rn()*62)*(1-Math.abs(bx-64)/90),l=(bx-64)*.45+(rn()-.5)*26,w=1.5+rn()*1.7,v=120+rn()*110|0;x.fillStyle='rgb('+(v*.86|0)+','+v+','+(v*.5|0)+')';x.beginPath();x.moveTo(bx-w,96);x.quadraticCurveTo(bx-w*.4+l*.3,96-h*.6,bx+l,96-h);x.quadraticCurveTo(bx+w*.8+l*.3,96-h*.55,bx+w,96);x.fill();}}
    const tex=new THREE.CanvasTexture(cn);tex.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.MeshLambertMaterial({map:tex,alphaTest:.34,side:THREE.DoubleSide});
    m.onBeforeCompile=sh=>{sh.uniforms.uT=time;sh.uniforms.uSunD=RU.uSunD;sh.uniforms.uSunC=RU.uSunC;
      sh.vertexShader='uniform float uT;attribute vec4 aP;attribute vec3 aQ;varying vec3 vG;varying float vH;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>',`float cr=cos(aQ.x),sr=sin(aQ.x);float dC=distance(cameraPosition.xz,aP.xz),k=aP.w*(1.-smoothstep(44.,62.,dC));vec3 q=position*k*vec3(1.15,.85,1.15);
 vec3 transformed=vec3(cr*q.x+sr*q.z,q.y,-sr*q.x+cr*q.z)+aP.xyz;transformed.xz+=vec2(sin(uT*1.9+aP.x*.6+aP.z*.35),cos(uT*1.5+aP.z*.7))*.05*position.y*k;vG=mix(vec3(.21,.26,.10),vec3(.37,.35,.16),smoothstep(.3,.8,aQ.y))*aQ.z;vH=position.y;`);
      sh.fragmentShader='varying vec3 vG;varying float vH;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vG*mix(.62,1.12,vH);').replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),nonPerturbedNormal=normal;float faceDirection=1.;');};
    m.customProgramCacheKey=()=>'nature6-grass';
    const base=new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5]),uv=new Float32Array([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1]),nr=new Float32Array(24);for(let i=0;i<8;i++)nr[i*3+1]=1;
    const by=new Map();for(const t of tufts){const k=Math.floor(t[0]/size)+','+Math.floor(t[2]/size);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(t);}
    for(const l of by.values()){const g=new THREE.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);g.setAttribute('position',new THREE.BufferAttribute(base,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('normal',new THREE.BufferAttribute(nr,3));
      const p=new Float32Array(l.length*4),q=new Float32Array(l.length*3),s=new THREE.Vector3();l.forEach((t,i)=>{p.set([t[0],t[1]-.03,t[2],t[3]],i*4);q.set([t[0]*7.1+t[2]*3.7,t[4],.75+.45*hash(i,t[0]*9)],i*3);s.x+=t[0];s.y+=t[1];s.z+=t[2];});s.multiplyScalar(1/l.length);
      g.setAttribute('aP',new THREE.InstancedBufferAttribute(p,4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(q,3));g.instanceCount=l.length;g.boundingSphere=new THREE.Sphere(s,size*.95);
      const o=new THREE.Mesh(g,m);o.name='Nature6:grass';o.receiveShadow=true;o.visible=false;scene.add(o);chunks.push([o,s,size]);}}

  return {land,pass,ridges,plant,grass,crag,vnoise,TU,RU,get forest(){return forest;},get grassChunks(){return chunks;},
    tick(){const p=camera.position,L=sun();RU.uHaze.value.copy(L.haze);RU.uSunD.value.copy(L.dir).normalize();RU.uSunC.value.copy(L.color).multiplyScalar(L.power/Math.PI);RU.uAmb.value.copy(L.amb);
      if(range)range.position.set(p.x,p.y*.9-14,p.z);nearTrees();for(const [o,s,z] of chunks)o.visible=(s.x-p.x)**2+(s.z-p.z)**2<(64+z*.72)**2;}};}
