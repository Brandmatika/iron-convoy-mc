/* ===== Деревья (0.49): ели и лиственные из снятых веток =====
   Атлас m/tex/branches_*.webp снят с объёмных веток (tools/branch-bake.html): у каждой своя хвоя и листья.
   Дерево: ствол с корой и карточки веток, 700-1300 треугольников. Дальние карточки снимает с них nature6.js. */
const CELL=[0,1,2,3,4,5].map(i=>({u:(i%3)/3,v:i<3?.5:0}));
const PAD=.012;
export const TREE8={
  Pine_1:{fir:1,H:14.5,w:.235,low:.10,n:27,seed:3},Pine_2:{fir:1,H:12.5,w:.27,low:.07,n:24,seed:8},Pine_3:{fir:1,H:16.5,w:.20,low:.16,n:30,seed:21},
  Pine_4:{fir:1,H:13.5,w:.215,low:.22,n:23,seed:34,thin:.8},Pine_5:{fir:1,H:7.5,w:.30,low:.04,n:18,seed:55},
  CommonTree_1:{H:9.5,seed:4,w:.40},CommonTree_3:{H:8.6,seed:13,w:.42},CommonTree_4:{H:9.8,seed:29,w:.36},CommonTree_5:{H:7.8,seed:41,w:.46},TwistedTree_1:{H:8,seed:63,w:.50},
  DeadTree_1:{H:7,seed:5,w:.36,dead:1},DeadTree_3:{H:6.4,seed:17,w:.40,dead:1}};

export function buildTrees8({THREE,ltex,wind}){
  const px=new THREE.DataTexture(new Uint8Array([60,80,45,0]),1,1);px.needsUpdate=true;
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
  const leafM=new THREE.MeshLambertMaterial({map:px,alphaTest:.4,side:THREE.DoubleSide,vertexColors:true});leafM.name='Trees8:leaf';leafM.alphaToCoverage=true;
  const SU={uW8:wind,uSun8:{value:V(0,1,0)},uSunC8:{value:new THREE.Color(0,0,0)}};
  leafM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,SU);
    sh.vertexShader='uniform float uW8;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 vec4 ip=instanceMatrix[3];float wh=clamp(position.y*.09,0.,1.3),rd=length(position.xz);
 transformed.xz+=vec2(sin(uW8*1.1+ip.x*.13+ip.z*.09),cos(uW8*.9+ip.z*.12))*.05*wh*wh;
 transformed.y+=sin(uW8*2.3+ip.x+position.x*1.7+position.z*1.3)*.022*rd;
#endif`);
    sh.fragmentShader='uniform vec3 uSun8,uSunC8;\n'+sh.fragmentShader
      // чем дальше дерево, тем мельче мип: альфа слабеет и крона лысеет, возвращаем
      .replace('#include <map_fragment>','#include <map_fragment>\n{vec2 t=vMapUv*vec2(1536.,1024.);float l=max(0.,.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t)))));diffuseColor.a*=1.+l*.13;}')
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{vec3 V8=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.25,.55)*uSunC8*pow(max(dot(V8,uSun8),0.),4.)*.5;}`);};
  leafM.customProgramCacheKey=()=>'trees8-leaf';
  const barkM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,vertexColors:true,envMapIntensity:.4});barkM.name='Trees8:bark';
  let left=2,ok=true,cb=null;const ready=g=>{ok=ok&&g;if(--left===0&&cb)cb(ok);};
  ltex('branches_diff',t=>{if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=8;leafM.map=t;leafM.needsUpdate=true;}ready(!!t);},true);
  ltex('bark_diff',t=>{if(t){barkM.map=t;barkM.needsUpdate=true;}ready(!!t);},true);ltex('bark_nor',t=>{if(t){barkM.normalMap=t;barkM.needsUpdate=true;}});
  

  function make(spec){let sd=spec.seed*7919%2147483647;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R();
    const L={p:[],n:[],u:[],c:[],i:[]},B={p:[],n:[],u:[],c:[],i:[]},H=spec.H;
    /* карточка ветки: полоса вдоль dir, прогиб вниз, цвет от тёмного у ствола к светлому на конце */
    const card=(P,dir,side,len,cell,hw,seg,droop,a0,a1,nf)=>{const C=CELL[cell],b=L.p.length/3;for(let s=0;s<=seg;s++){const t=s/seg,q=P.clone().addScaledVector(dir,len*t);q.y-=droop*len*t*t;
        for(const k of [-1,1]){const v=q.clone().addScaledVector(side,k*hw*len),n=nf(v,t),a=a0+(a1-a0)*t;L.p.push(v.x,v.y,v.z);L.n.push(n.x,n.y,n.z);L.c.push(a,a,a*.97);
          L.u.push(C.u+(PAD+t*(1-2*PAD))/3,C.v+(.5-k*hw*(1-2*PAD))*.5);}
        if(s){const v=b+s*2;L.i.push(v-2,v-1,v,v-1,v+1,v);}}};
    const tube=(pts,rad,N,a=1)=>{const b=B.p.length/3;let len=0;pts.forEach((p,i)=>{const d=(pts[i+1]||p).clone().sub(pts[i-1]||p).normalize(),x=d.clone().cross(Math.abs(d.z)>.9?V(1,0,0):V(0,0,1)).normalize(),y=x.clone().cross(d);if(i)len+=p.distanceTo(pts[i-1]);
        for(let k=0;k<=N;k++){const g=k/N*Math.PI*2,n=x.clone().multiplyScalar(Math.cos(g)).addScaledVector(y,Math.sin(g)),r=rad[i];B.p.push(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r);B.n.push(n.x,n.y,n.z);const c=a*(.75+.25*Math.min(1,p.y/2));B.c.push(c,c,c);B.u.push(k/N*Math.max(1,Math.round(rad[0]*7)),len*.42);
          if(i&&k){const v=b+i*(N+1)+k;B.i.push(v,v-1,v-N-1,v-1,v-N-2,v-N-1);}}});};
    if(spec.fir){
      const bx=rr(-.02,.02)*H,bz=rr(-.02,.02)*H,axis=t=>V(bx*t*t,H*t,bz*t*t),r0=H*.0165;
      tube([0,.03,.15,.35,.6,.85,1].map(axis),[1.5,1.05,.92,.75,.5,.2,.03].map(k=>r0*k),8,.92);
      let ga=R()*6.28;const N=spec.n;for(let l=0;l<N;l++){const t=spec.low+(1-spec.low)*Math.pow((l+.3*R())/N,.92),up=(t-spec.low)/(1-spec.low),m=up>.82?4:5;ga+=1.1;
        for(let k=0;k<m;k++){if(R()<(up<.12?.35:.05))continue;const a=ga+k/m*6.283+rr(-.28,.28),prof=Math.pow(1-up,.80)*(up<.14?.72+up*2:1)+.035,len=spec.w*H*prof*rr(.74,1.14)*(spec.thin||1)*1.22;if(len<.25)continue;
          const el=-.30+.92*up*up+rr(-.08,.08),dir=V(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)),h=dir.clone().cross(UP).normalize(),roll=rr(-.42,.42),nr=h.clone().cross(dir),side=h.clone().multiplyScalar(Math.cos(roll)).addScaledVector(nr,Math.sin(roll));
          const P=axis(Math.min(.995,t)),big=R()<.6,ao=.13+.16*up,nf=(v,q)=>V(Math.cos(a)*.80,.50,Math.sin(a)*.80).addScaledVector(side,(v.clone().sub(P).dot(side))/len*.9).normalize();
          card(P,dir,side,len,big?0:1,big?.40:.33,3,-.10+.26*(1-up),ao,.66+.16*up,nf);
          // вторая лапа под углом: ветка объёмная, если смотреть сбоку
          if(len>H*.055){const s2=h.clone().multiplyScalar(Math.cos(roll+1.25)).addScaledVector(nr,Math.sin(roll+1.25));card(P.clone().addScaledVector(dir,len*.12),dir,s2,len*.82,2,.17,2,-.06+.26*(1-up),ao*.9,.56+.14*up,nf);}}}
      for(let k=0;k<3;k++){const a=k*1.05;card(axis(.925),UP,V(Math.cos(a),0,Math.sin(a)),H*.085,2,.17,1,0,.8,1.1,()=>V(0,1,0));}
      // сухие нижние сучья
      for(let k=0;k<7;k++){const a=R()*6.28,t=rr(.04,spec.low+.05),d=V(Math.cos(a),rr(-.25,.05),Math.sin(a)).normalize();card(axis(t),d,d.clone().cross(UP).normalize(),H*rr(.05,.10),5,.36,1,.1,.55,.7,()=>V(0,1,0));}
    }else{
      const ctr=V(0,H*.66,0),rad=spec.w*H,tips=[];
      const grow=(P,d,len,r,dep)=>{const pts=[P],rs=[r];let q=P.clone(),e=d.clone();const n=dep===0?4:3;for(let i=1;i<=n;i++){e.add(V(rr(-.16,.16),dep?rr(0,.16):.02,rr(-.16,.16))).normalize();q=q.clone().addScaledVector(e,len/n);pts.push(q);rs.push(r*(1-.42*i/n));}
        if(dep===0){rs[0]*=1.45;rs[1]*=1.02;}tube(pts,rs,dep===0?8:dep===1?6:4,dep?.86:.95);
        if(dep<3){const m=dep===0?rr(4,6)|0:dep===1?4:3,g0=R()*6.28;for(let i=0;i<m;i++){const g=g0+i/m*6.283+rr(-.4,.4),s=dep===0?rr(.45,1.0):rr(.3,1),at=pts[Math.min(n,Math.max(1,Math.round(s*n)))],tilt=dep===0?rr(.30,.85):rr(.45,.95);
            const x=e.clone().cross(V(.3,.2,.9)).normalize(),y=x.clone().cross(e),dd=e.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(x,Math.cos(g)*Math.sin(tilt)).addScaledVector(y,Math.sin(g)*Math.sin(tilt)).normalize();if(dep&&dd.y<-.15)dd.y*=-.4;
            grow(at,dd.normalize(),len*(dep===0?rr(.60,.82):rr(.50,.68)),r*(dep===0?.52:.5),dep+1);}}
        if(dep>=2)tips.push([q,e.clone(),dep]);if(dep===3)tips.push([pts[1],e.clone(),dep]);};
      grow(V(0,-.05,0),V(rr(-.06,.06),1,rr(-.06,.06)).normalize(),H*.40,H*.020,0);
      const nf=v=>{const n=v.clone().sub(ctr);n.y=n.y*1.1+rad*.35;return n.normalize();};
      for(const [q,e] of tips){const n=spec.dead?1:2;for(let k=0;k<n;k++){const g=R()*6.28,d=e.clone().multiplyScalar(.5).add(V(Math.cos(g),rr(-.35,.55),Math.sin(g)).multiplyScalar(.8)).normalize(),h=d.clone().cross(V(rr(-.4,.4),1,rr(-.4,.4))).normalize(),len=spec.dead?H*rr(.10,.17):H*rr(.135,.20);
          const o=Math.min(1,q.distanceTo(ctr)/rad),ao=.42+.52*o*o+.12*Math.max(0,(q.y-ctr.y)/rad);card(q.clone().addScaledVector(d,-len*.22),d,h,len,spec.dead?5:R()<.5?3:4,.49,2,spec.dead?0:rr(.05,.30),ao*.62,ao*.86,spec.dead?()=>V(0,1,0):nf);}}
      // крона округлая: недостающие ветки по поверхности и внутри неровного шара
      if(!spec.dead)for(let k=0;k<96;k++){const g=k*2.399963,y=1-2*(k+.5)/96,q=Math.sqrt(1-y*y),lump=.80+.26*Math.sin(g*2.1+spec.seed)*Math.cos(y*4.3+spec.seed*.7),in_=k%3?rr(.72,.98):rr(.35,.7),C=V(0,H*.66,0),d0=V(Math.cos(g)*q,y,Math.sin(g)*q);
          const P=C.clone().add(V(d0.x*rad*.86,d0.y*H*.31,d0.z*rad*.86).multiplyScalar(in_*lump));if(P.y<H*.36)continue;
          const d=d0.clone().add(V(rr(-.7,.7),rr(-.3,.6),rr(-.7,.7))).normalize(),h=d.clone().cross(V(rr(-.5,.5),1,rr(-.5,.5))).normalize(),len=H*rr(.13,.19),ao=.24+.40*in_*in_+.14*Math.max(0,d0.y);card(P.addScaledVector(d,-len*.3),d,h,len,R()<.5?3:4,.49,2,rr(.05,.3),ao*.8,ao*1.12,nf);}
      }
    const geo=(G)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(G.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(G.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));g.setIndex(G.i);g.computeBoundingSphere();return g;};
    return [{geo:geo(B),mt:barkM,leaf:false,small:false,t8:true},{geo:geo(L),mt:leafM,leaf:true,small:false,t8:true}];}

  return {SU,make,leafM,barkM,onReady(f){cb=f;if(left<=0)f(ok);},
    /* подменяет мультяшные деревья; возвращает число треугольников */
    apply(TREEM){let n=0;for(const k in TREE8){const p=make(TREE8[k]);TREEM[k]=p;n=Math.max(n,(p[0].geo.index.count+p[1].geo.index.count)/3);}return n;}};}
