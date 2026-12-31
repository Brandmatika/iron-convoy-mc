/* ===== Ступень 8В · лица, бороды, волосы, головные уборы, очки (0.54) =====
   Лицо: форма черепа меняется вершинами. Борода и волосы: пряди-ленты с картой волоса, корни на коже, рост по касательной.
   Всё, что крепится к голове, собирается в две сетки: волосы и твёрдые вещи. */
const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t,bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2)),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647;};
/* шесть типов лица: нос шире/длиннее, челюсть, подбородок, щёки, скулы, надбровье, прищур, уши */
export const FACES=[{nw:.0,nl:.0,jaw:.0,chin:.0,cheek:.0,bone:.0,brow:.4,eye:.45,nose:.3},{nw:.8,nl:.2,jaw:.9,chin:.4,cheek:.7,bone:-.2,brow:.8,eye:.7,nose:.6},{nw:-.2,nl:.8,jaw:-.5,chin:.3,cheek:-.8,bone:.8,brow:.6,eye:.55,nose:.8},
 {nw:1.1,nl:-.2,jaw:1.2,chin:-.2,cheek:1.3,bone:.0,brow:.3,eye:.85,nose:.4},{nw:.4,nl:.6,jaw:.3,chin:.9,cheek:-.3,bone:.5,brow:1.1,eye:.75,nose:1},{nw:.2,nl:-.3,jaw:.6,chin:.1,cheek:.3,bone:.3,brow:.7,eye:.4,nose:-.1}];
export function facePoint(x,y,z,F,lid){if(y<1.50)return [x,y,z];const ax=Math.abs(x),s=Math.sign(x),fr=S(.0,.07,z);let X=x,Y=y,Z=z;
  X+=s*F.nw*.0045*bell(y,1.655,.016)*bell(ax,.013,.010)*S(.07,.10,z);Z+=F.nose*.006*bell(x,0,.014)*bell(y,1.672,.022)*S(.07,.10,z);Y-=F.nl*.005*bell(x,0,.018)*bell(y,1.655,.016)*S(.075,.1,z);
  X+=s*(F.jaw*.0085*bell(y,1.605,.032)*S(.025,.06,ax)*S(1.54,1.575,y));Y-=F.chin*.007*bell(y,1.578,.022)*fr;Z+=F.chin*.004*bell(y,1.585,.018)*bell(x,0,.03)*fr;
  const ch=F.cheek*.0075*bell(y,1.635,.030)*bell(ax,.052,.024)*fr;X+=s*ch;Z+=ch*.35;Z+=F.bone*.005*bell(y,1.668,.014)*bell(ax,.05,.018)*fr;Z+=F.brow*.0045*bell(y,1.727,.013)*bell(ax,.03,.026)*fr;
  // второй подбородок у полных
  if(F.cheek>.5){const u=(F.cheek-.5)*.016*bell(y,1.560,.022)*S(.0,.05,z+.02)*(1-S(.05,.085,ax));Y-=u;Z+=u*.8;}
  if(lid){const e=F.eye*.34*bell(ax,.0315,.019)*S(.02,.0,Math.abs(y-1.697)-.004)*fr;Y=mix(Y,1.695,e*bell(y,1.697,.022));}
  return [X,Y,Z];}
export function buildFace8({THREE,CHR,sway}){
  const V=THREE.Vector3,B=CHR.bodyGeo,P=B.attributes.position,N=B.attributes.normal,I=B.index.array,RG=CHR.region;
  /* карта волоса: четыре пряди по столбцам, корень снизу */
  const HAIR=(()=>{const W=512,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),R=rng(77);g.clearRect(0,0,W,H);g.lineCap='round';
    for(let col=0;col<4;col++){const n=[34,24,42,17][col];for(let k=0;k<n;k++){const u=(k+.5)/n,x0=col*128+10+u*108,len=H*(.55+.45*Math.pow(R(),.6)*(1-Math.abs(u-.5)*.9)),w=.9+R()*1.9,l=140+R()*115|0,bx=(R()-.5)*26,ex=(u-.5)*-34+(R()-.5)*22;
      for(let q=0;q<10;q++){const t=q/10,t2=(q+1.15)/10,at=t=>{const y=H-t*len,x=x0+bx*Math.sin(t*3)+ex*t*t;return [x,y];};g.strokeStyle=`rgb(${l},${l},${l})`;g.lineWidth=Math.max(.7,w*(1-t*.78));g.beginPath();g.moveTo(...at(t));g.lineTo(...at(Math.min(1,t2)));g.stroke();}}}
    // тёмный цвет под прозрачностью, чтобы края не светились
    const d=g.getImageData(0,0,W,H);for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]<8){d.data[i]=d.data[i+1]=d.data[i+2]=170;}
    const t=new THREE.DataTexture(new Uint8Array(d.data.buffer.slice(0)),W,H,THREE.RGBAFormat);
    const f=new Uint8Array(W*H*4);for(let y=0;y<H;y++)f.set(d.data.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);t.image.data=f;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t;})();
  const headT=[];for(let k=0;k<I.length;k+=3)if(RG[I[k]]===0&&RG[I[k+1]]===0&&RG[I[k+2]]===0)headT.push([I[k],I[k+1],I[k+2]]);
  const at=(t,u,v,F)=>{const w=1-u-v,p=[0,0,0],n=[0,0,0];t.forEach((i,k)=>{const q=[w,u,v][k];p[0]+=P.getX(i)*q;p[1]+=P.getY(i)*q;p[2]+=P.getZ(i)*q;n[0]+=N.getX(i)*q;n[1]+=N.getY(i)*q;n[2]+=N.getZ(i)*q;});return {p:facePoint(...p,F),b:p,n:new V(...n).normalize()};};
  const area=t=>{const a=[0,1,2].map(q=>new V(P.getX(t[q]),P.getY(t[q]),P.getZ(t[q])));return a[1].sub(a[0]).cross(a[2].sub(a[0])).length()/2;};
  /* корни равномерно по площади внутри маски */
  function roots(mask,n,R,F){const L=[];let tot=0;for(const t of headT){let m=0;for(const i of t)m=Math.max(m,mask(P.getX(i),P.getY(i),P.getZ(i)));if(m>0){const a=area(t);tot+=a;L.push([t,tot]);}}
    const out=[];let guard=0;while(out.length<n&&guard++<n*8){const r=(out.length+R())/n*tot%tot,r2=R()*tot,q=L.find(x=>x[1]>=(guard>n*2?r2:r));if(!q)continue;let u=R(),v=R();if(u+v>1){u=1-u;v=1-v;}const h=at(q[0],u,v,F);if(mask(...h.b)>R())out.push(h);}return out;}
  /* линия бороды и линия волос */
  const lips=(ax,y)=>ax<.026&&y>1.612&&y<1.638;
  MASK.beard=(x,y,z)=>{const ax=Math.abs(x);if(z<-.028||y<1.548||y>1.70)return 0;if(y<1.575&&z<.045)return .25;const top=1.634+.050*S(.035,.078,ax);if(ax<.036&&y>1.637)return y<1.654&&z>.06?1:0;if(lips(ax,y))return 0;return y<top?1:0;};
  const hairline=(x,z)=>1.668+.084*S(-.07,.08,z)-.014*S(.025,.071,Math.abs(x));
  const scalp=(x,y,z)=>y>hairline(x,z)+.004&&y>1.6?1:z<-.055&&y>1.612&&Math.abs(x)<.075?1:0;
  /* одна прядь-лента: точки пути, ширина, столбец карты */
  function card(G,pts,side,w,col,shade,s0,s1){const o=G.p.length/3,n=pts.length;for(let i=0;i<n;i++){const t=i/(n-1),q=pts[i],ww=w*(.75+.5*Math.sin(Math.min(1,t*1.3)*2.4))*.5,a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],d=b.clone().sub(a).normalize(),nn=side.clone().cross(d).normalize();
      for(const e of [-1,1]){G.p.push(q.x+side.x*ww*e,q.y+side.y*ww*e,q.z+side.z*ww*e);const nb=nn.clone().multiplyScalar(nn.dot(q.clone().sub(G.c))>=0?1:-1).addScaledVector(q.clone().sub(G.c).normalize(),.9).addScaledVector(side,e*.35).normalize();G.n.push(nb.x,nb.y,nb.z);G.u.push((col+.04+.92*(e*.5+.5))/4,t*.985+.01);G.s.push(mix(s0,s1,t));const k=shade*mix(.55,1.12,t);G.h.push(k);}
      if(i<n-1){const a=o+i*2;G.i.push(a,a+1,a+2,a+1,a+3,a+2);}}}
  const mesh=(G,color,tip,key)=>{const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',G.p,3);f('normal',G.n,3);f('uv',G.u,2);f('aSw',G.s,1);f('aH',G.h,1);g.setIndex(G.i);g.computeBoundingSphere();
    const c=new THREE.Color(color).convertSRGBToLinear(),m=new THREE.MeshStandardMaterial({color:c,map:HAIR,alphaTest:.42,roughness:.62,metalness:0,side:THREE.DoubleSide,envMapIntensity:.35});m.alphaToCoverage=true;
    m.onBeforeCompile=sh=>{sh.vertexShader='attribute float aH;varying float vH;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=aH;');
      sh.fragmentShader='varying float vH;\n'+sh.fragmentShader.replace('#include <map_fragment>',`vec4 hT=texture2D(map,vMapUv);vec2 hs=fwidth(vMapUv)*512.;diffuseColor.a=hT.a*(1.+clamp(log2(max(max(hs.x,hs.y),1.)),0.,4.)*.33);diffuseColor.rgb*=mix(.35,1.35,hT.r*hT.r)*vH*1.25;`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};
    const u=sway(m);const old=m.customProgramCacheKey;m.customProgramCacheKey=()=>'hair8v';const o=new THREE.Mesh(g,m);o.castShadow=true;o.name=key;return {mesh:o,u};};
  const G0=c=>({p:[],n:[],u:[],s:[],h:[],i:[],c});
  const STY={full:{n:340,L:.048,w:.018,d:[0,-.75,.45],f:.5},long:{n:330,L:.125,w:.023,d:[0,-1,.32],f:.75},bush:{n:400,L:.085,w:.022,d:[0,-.8,.42],f:.35},short:{n:380,L:.026,w:.013,d:[0,-.95,.36],f:.1},goatee:{n:150,L:.060,w:.018,d:[0,-1,.35],f:.7},stache:{n:0},horseshoe:{n:110,L:.026,w:.013,d:[0,-1,.2],f:0}};
  function beard(style,hex,seed,F){const R=rng(seed*131+7),G=G0(new V(0,1.63,.0)),Q=STY[style]||STY.full,M=MASK.beard;
    const mask=style==='goatee'?(x,y,z)=>Math.abs(x)<.034&&z>.045&&y<1.635?M(x,y,z):0:style==='horseshoe'?(x,y,z)=>Math.abs(x)>.022&&Math.abs(x)<.040&&z>.05&&y>1.572&&y<1.640?1:0:(x,y,z)=>y>1.637&&Math.abs(x)<.036?0:M(x,y,z);
    if(Q.n)for(const r of roots(mask,Q.n,R,F)){const p=new V(...r.p),ax=Math.abs(r.b[0]),y=r.b[1],low=S(1.655,1.585,y),L=Q.L*(.35+.65*low)*(.75+.5*R())*(1-.35*S(.03,.08,ax)*(style==='long'?1:.5)),d=new V(...Q.d),n=r.n.clone();d.x+=Math.sign(r.b[0])*.12*(1-Q.f);d.normalize();
      const dir=n.clone().multiplyScalar(.75).addScaledVector(d,.8).normalize(),side=new V().crossVectors(d,n);if(side.length()<.05)side.set(1,0,0);side.normalize().applyAxisAngle(n,(R()-.5)*.5);const seg=Q.L>.03?4:2,pts=[p.clone().addScaledVector(n,-.002)];let q=p.clone().addScaledVector(n,.001);
      for(let i=1;i<=seg;i++){dir.lerp(d,.42).normalize();q=q.clone().addScaledVector(dir,L/seg);q.x-=q.x*Q.f*.20*low*(i/seg);q.x+=(R()-.5)*.004;q.z+=(R()-.5)*.003;pts.push(q);}
      card(G,pts,side,Q.w*(.8+.5*R())*(.5+.5*low),R()*4|0,.75+.4*R(),0,cl(Q.L*low*6,0,1));}
    // усы: пряди от середины к углам рта
    if(style!=='none')for(let k=0;k<78;k++){const s=k%2?1:-1,t=R(),x=s*(.003+t*.031),y=1.6535-R()*.012-t*.006;let b=null,bd=9;for(const [a] of headT){const X=P.getX(a),Y=P.getY(a),Z=P.getZ(a);if(Z<.06)continue;const dd=(X-x)**2+(Y-y)**2;if(dd<bd){bd=dd;b=a;}}
      const big=style==='stache'||style==='horseshoe'?1.25:1,z=facePoint(x,y,P.getZ(b),F)[2],n=new V(N.getX(b)*.5,N.getY(b)*.3,N.getZ(b)).normalize(),p=new V(x,y,z+.0015),L=(.016+.012*t)*big,dir=new V(s*(.55+.3*t),-.62-(t>.7?.4:0),.30).normalize(),side=new V().crossVectors(dir,n).normalize(),pts=[p];let q=p;for(let i=1;i<=3;i++){dir.y-=.16;dir.z-=.14*i;dir.normalize();q=q.clone().addScaledVector(dir,L/3);pts.push(q);}
      card(G,pts,side,.0095*big,R()*4|0,.75+.4*R(),0,.03);}
    return mesh(G,hex,0,'Hair8:beard/'+style);}
  /* череп как эллипсоид: пряди обтекают его */
  const HC=new V(0,1.700,-.014),HR=new V(.0885,.112,.112),skull=(p,off)=>{const d=p.clone().sub(HC),k=Math.hypot(d.x/(HR.x+off),d.y/(HR.y+off),d.z/(HR.z+off));if(k<1)p.copy(HC).addScaledVector(d,1/k);return p;};
  const HS={slick:{n:260,L:.13,w:.026,seg:5},long:{n:330,L:.34,w:.030,seg:8},tail:{n:240,L:.15,w:.024,seg:6},crop:{n:320,L:.026,w:.016,seg:2}};
  function hair(style,hex,seed,F,capRim){const Q=HS[style];if(!Q)return null;const R=rng(seed*59+3),G=G0(HC),mask=(x,y,z)=>capRim&&y>capRim(z)-.004?0:scalp(x,y,z);
    for(const r of roots(mask,capRim?Math.round(Q.n*.55):Q.n,R,F)){const p=new V(...r.p),n=r.n.clone(),s=Math.sign(p.x)||1,L=Q.L*(.7+.45*R())*(capRim&&style==='slick'?.5:1),front=S(.0,.09,p.z);let dir=n.clone().multiplyScalar(style==='crop'?.7:style==='long'?.12:.3).add(style==='long'?new V(s*(.75+.3*front),.0,-.55):new V(s*.10,.05,-1)).normalize();const pts=[p.clone().addScaledVector(n,-.002)];let q=p.clone().addScaledVector(n,.002);const lift=.004+.012*R()*(style==='crop'?.4:1);
      for(let i=1;i<=Q.seg;i++){const t=i/Q.seg;if(style==='long'||style==='slick'){if(style==='long'){const k=.30+.5*t;dir.lerp(new V(s*.10,-1,-.10),k);}else{dir.y-=.30*t+.05;dir.x*=.9;}}
        else if(style==='tail'){const k=new V(0,1.655,-.150).sub(q),far=k.length();if(!pts.t&&far>.03)dir.lerp(k.normalize(),.6);else{pts.t=1;dir.lerp(new V((R()-.5)*.2,-1,-.15),.7);}}
        else dir.y-=.1;
        dir.normalize();q=q.clone().addScaledVector(dir,L/Q.seg);skull(q,lift);if(style==='long'){// шея, плечи и лицо
            if(q.y<1.60){const rr=.080+.12*S(1.57,1.50,q.y);const l=Math.hypot(q.x,q.z+.045);if(l<rr){q.x*=rr/l;q.z=-.045+(q.z+.045)*rr/l;}}if(q.z>.055&&Math.abs(q.x)<.09)q.x=Math.sign(q.x||s)*.092;q.x+=(R()-.5)*.010;q.z+=(R()-.5)*.008;}pts.push(q);}
      const side=new V().crossVectors(pts[1].clone().sub(pts[0]),n);if(side.length()<1e-5)side.set(1,0,0);side.normalize();const w=S(1.66,1.56,pts[pts.length-1].y);card(G,pts,side,Q.w*(.8+.5*R()),R()*4|0,.72+.42*R(),0,style==='long'||style==='tail'?w:0);}
    return mesh(G,hex,0,'Hair8:'+style);}
  /* --- твёрдые вещи: шапка, кепка, каска, очки одной сеткой с цветом вершин и блеском в alpha --- */
  const parts=()=>({p:[],n:[],c:[],i:[]});
  const add=(A,g,hex,gloss)=>{const o=A.p.length/3,c=new THREE.Color(hex).convertSRGBToLinear();if(!g.attributes.normal)g.computeVertexNormals();A.p.push(...g.attributes.position.array);A.n.push(...g.attributes.normal.array);for(let k=0;k<g.attributes.position.count;k++)A.c.push(c.r,c.g,c.b,gloss);for(const k of g.index?g.index.array:[...Array(g.attributes.position.count).keys()])A.i.push(o+k);};
  const surf=(nu,nv,f)=>{const p=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(...f(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(a,b,c,b,d,c);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
    const n=g.attributes.normal;for(let j=0;j<=nv;j++){const a=j*(nu+1),b=a+nu;if(Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2])<1e-5)for(let q=0;q<3;q++){const s=n.getComponent(a,q)+n.getComponent(b,q);n.setComponent(a,q,s/2);n.setComponent(b,q,s/2);}}return g;};
  const dome=(u,v,off,y0,tilt,bump=0)=>{const a=u*Math.PI*2,h=v*Math.PI/2,r=1+bump,c=Math.cos(h),x=Math.sin(a)*c*(HR.x+off)*r,z=Math.cos(a)*c*(HR.z+off)*r,top=1.816+off,y=y0+Math.sin(h)*(top-y0)*r;return [x,y+tilt*z*c,z+HC.z+.004];};
  const GEAR={
    beanie(A,hex){const rib=(u)=>.010*Math.abs(Math.sin(u*Math.PI*25));add(A,surf(102,7,(u,v)=>dome(u,v,.012,1.728,.13,rib(u)*(1-v*.7))),hex,0);
      add(A,surf(102,3,(u,v)=>{const w=v*2-1,a=dome(u,.02,.019+.004*(1-w*w),1.728,.13,rib(u));a[1]+=w*.021+.004;return a;}),hex,0);},
    cap(A,hex){add(A,surf(40,9,(u,v)=>{const b=.004*Math.pow(Math.abs(Math.cos(u*Math.PI*6)),30)*-1;const q=dome(u,v,.010,1.733,.05,b);const f=Math.max(0,Math.cos(u*Math.PI*2));q[1]+=.010*f*v*(1-v)*4;q[2]+=.012*f*(1-v)*v*2;return q;}),hex,.02);
      for(const s of [0,1])add(A,surf(20,5,(u,v)=>{const a=(u-.5)*2.15,rx=(HR.x+.010),rz=(HR.z+.012),x=Math.sin(a)*rx*(1+v*.03),z0=Math.cos(a)*rz+HC.z+.004,ex=.072*Math.sqrt(Math.max(0,1-(a/1.2)**2))*v;return [x,1.7385+.05*z0-ex*.30-.022*(x/rx)**2*v-s*.003,z0+ex];}),s?0x0a0a0b:hex,.02);
      add(A,new THREE.SphereGeometry(.0055,8,6).translate(0,1.829,-.012),hex,.02);add(A,new THREE.TorusGeometry(.0155,.0022,6,22).rotateX(-.42).translate(0,1.779,.1185),0xff7a1a,.05);for(let k=0;k<4;k++)add(A,new THREE.BoxGeometry(.027,.0022,.003).rotateZ(k*.785).rotateX(-.42).translate(0,1.779,.1183),0xe9e2d2,.05);},
    helmet(A){add(A,surf(44,12,(u,v)=>{const q=dome(u,v,.021,1.738,.16),b=Math.max(0,-Math.cos(u*Math.PI*2));q[1]-=.018*b*(1-v);return q;}),0x060607,1);add(A,surf(44,4,(u,v)=>{const w=v*6.283,q=dome(u,.0,.021+.004*Math.cos(w),1.738,.16),b=Math.max(0,-Math.cos(u*Math.PI*2));q[1]+=.004*Math.sin(w)-.018*b;return q;}),0x101012,.3);
      for(const s of [-1,1])add(A,surf(2,8,(u,v)=>{const w=(u-.5)*.013;return [s*mix(.094-.012*S(0,.3,v),.018,S(.5,1,v)),mix(1.735,1.553,Math.sin(v*1.571)),mix(-.004,.052,v)+w];}),0x0d0c0b,0);}};
  function shades(A,type){const w=type==='square'?.0262:.0245,lens=(u,v,s,g)=>{let a=(u-.5)*2,b=(v-.5)*2;let x,y;if(type==='square'){const e=Math.max(Math.abs(a),Math.abs(b)),k=e/Math.pow(Math.abs(a)**5+Math.abs(b)**5+1e-9,.2);a*=k;b*=k;x=a*(w+g);y=b*(.0150+g)*(1+.12*a)-.001*a*a*2;}else{const r=Math.hypot(a,b)||1,m=Math.max(Math.abs(a),Math.abs(b))/r;const X=a*m,Y=b*m;x=X*(w+g)*(Y<0?1-.10*-Y:1);y=Y*(.0195+g)-(Y<0?.002*X:0)-.001;}
      const gx=s*.0325+s*x;return [gx,y,-(Math.abs(gx)**2)*6.6];};
    const zf=.1035,y0=1.702,T=g=>g.rotateX(.03).translate(0,y0,zf);for(const s of [-1,1]){const fl=g=>{if(s<0){const i=g.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t;}g.computeVertexNormals();}return g;};
      add(A,T(fl(surf(10,8,(u,v)=>{const q=lens(u,v,s,0);q[2]+=.0012+.003*(1-(u*2-1)**2)*(1-(v*2-1)**2);return q;}))),type==='square'?0x030304:0x0b0a08,1);
      // оправа: трубка по контуру
      const n=36,fr=type==='square'?.0031:.0011,edge=k=>{const t=(k%n)/n*4,q=t%1;const [u,v]=t<1?[q,0]:t<2?[1,q]:t<3?[1-q,1]:[0,1-q];return new V(...lens(u,v,s,fr*.4));},pts=[...Array(n)].map((_,k)=>edge(k));add(A,T(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true,'centripetal'),32,fr,4,true)),type==='square'?0x050505:0xb8a878,type==='square'?.9:.8);
      const h=type==='square'?.0035:.0013;add(A,T(surf(4,6,(u,v)=>{const a=u*6.283;const X=s*mix(.0575,.0835,S(0,.45,v)),z=mix(-.0225,-.112,v),y=mix(.009,.004-.018*S(.75,1,v),v);return [X+Math.cos(a)*.0016,y+Math.sin(a)*h,z];})),0x080808,.7);}
    add(A,T(surf(4,6,(u,v)=>{const a=u*6.283,x=(v-.5)*.016;return [x,.0065-(x*x)*30+Math.sin(a)*(type==='square'?.003:.0011),.0015+Math.cos(a)*.0018];})),type==='square'?0x050505:0xb8a878,.8);
    if(type!=='square')add(A,T(surf(4,6,(u,v)=>{const a=u*6.283,x=(v-.5)*.034;return [x,.0165+Math.sin(a)*.0011,-.001+Math.cos(a)*.0011];})),0xb8a878,.8);}
  let GM=null;const gearMat=()=>{if(GM)return GM;GM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,side:THREE.DoubleSide,envMapIntensity:.9});GM.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.10,vColor.a);');};GM.customProgramCacheKey=()=>'gear8v';return GM;};
  const cache=new Map();
  function gear(hat,hex,glass){const k=[hat,hex,glass].join();if(!hat&&!glass)return null;if(!cache.has(k)){const A=parts();if(GEAR[hat])GEAR[hat](A,hex);if(glass)shades(A,glass);if(!A.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,4));g.setIndex(A.i);g.computeBoundingSphere();cache.set(k,g);}
    const m=new THREE.Mesh(cache.get(k),gearMat());m.castShadow=true;m.name='Gear8:'+k;return m;}
  /* форма лица на теле и бровях */
  function shape(geo,F,brow){const p=geo.attributes.position.clone();for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<1.5)continue;if(brow){const m=1.7245+.004*S(.02,.05,Math.abs(x));y=m+(y-m)*.62-.0025;z-=.0012;}p.setXYZ(i,...facePoint(x,y,z,F,!brow));}geo.setAttribute('position',p);geo.computeVertexNormals();}
  return {beard,hair,gear,shape,HAIR,capRim:{beanie:z=>1.716+.13*z,cap:z=>1.730+.05*z,helmet:z=>1.728+.16*z,kerchief:z=>1.697+.16*z}};}
const MASK={};
/* внешность по номеру: повторяется от запуска к запуску */
export function face8(i,R){const h=n=>{const x=Math.sin((i+1)*91.7+n*217.3)*43758.5453;return x-Math.floor(x);},pick=(a,n)=>a[Math.floor(h(n)*a.length)];
  return {face:Math.floor(h(1)*FACES.length),beard:R.beard?pick(['bush','full','long','bush','short','goatee'],2):pick(['stache','horseshoe','short','none','full'],3),hair:pick(['bald','crop','slick','long','tail','bald'],4),hat:pick(['','','kerchief','beanie','cap','helmet'],5),hatCol:pick([0x121214,0x121214,0x1c2430,0x2a1713],6),glass:h(7)<.62?pick(['square','aviator'],8):'',tan:h(9)};}
