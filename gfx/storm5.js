/* ===== Ступень 5 · лучи фонарей и фар, ливень =====
   Лучи — конусы, внутри которых шейдер сам считает длину пути взгляда и копит свет в 5 точек
   с медленным шумом. Отдельного прохода сцены нет: все фонари — один вызов, фары — второй.
   Ливень — тысячи тонких струй одним вызовом; струя светится только там, где на неё попадает свет.
   Ореолов нет: луч гаснет, если смотреть прямо в лампу. Мигания нет: всё меняется плавно. */
const NL=6,NH=3;
const BEAM_V=`
attribute vec4 aA;attribute vec4 aD;attribute vec3 aC;uniform float uPow;
varying vec3 vW;varying vec4 vA;varying vec4 vD;varying vec3 vC;
void main(){vA=aA;vD=aD;vC=aC;vec3 d=aD.xyz;vec3 u=abs(d.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.);vec3 r=normalize(cross(u,d)),f=cross(r,d);
 // конус длиной aA.w с вершиной в лампе, aD.w — тангенс половины угла
 float t=position.y*aA.w,R=t*aD.w+.05;vec3 w=aA.xyz+d*t+(r*position.x+f*position.z)*R;vW=w;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(dot(aC,vec3(1.))<.001)gl_Position=vec4(2.,2.,2.,1.);}`;
const BEAM_F=`
uniform float uT,uPow,uDen,uFace;varying vec3 vW;varying vec4 vA;varying vec4 vD;varying vec3 vC;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 rd=normalize(vW-cameraPosition),d=vD.xyz,co=vW-vA.xyz;float L=vA.w,k2=1./(1.+vD.w*vD.w);
 // второй выход взгляда из конуса, из его дна или из земли
 float dv=dot(rd,d),cv=dot(co,d),a=dv*dv-k2,b=2.*(dv*cv-dot(rd,co)*k2),t1=1e3;if(abs(a)>1e-4)t1=-b/a;
 if(t1<.01)t1=1e3;if(dv>1e-3)t1=min(t1,(L-cv)/dv);if(dv<-1e-3)t1=min(t1,-cv/dv);if(rd.y<-1e-3)t1=min(t1,(.03-vW.y)/rd.y);
 t1=clamp(t1,0.,30.);float s=0.,j=h3(vec3(gl_FragCoord.xy,1.));
 for(int i=0;i<5;i++){vec3 p=co+rd*t1*(float(i)+.25+.5*j)/5.;float y=dot(p,d);if(y<.02||y>L)continue;
  float rr=length(p-d*y)/(y*vD.w+.05),e=1.-smoothstep(.15,1.,rr);
  vec3 q=p+vA.xyz;float n=.55+.9*n3(q*vec3(.55,.8,.55)+vec3(uT*.25,-uT*.12,uT*.18));
  s+=e*e*n*(1.-smoothstep(.6,1.05,y/L))/(1.+y*y*.03);}
 float face=mix(1.,1.-smoothstep(.45,.93,abs(dv)),uFace);
 float near=smoothstep(.6,3.2,distance(vW,cameraPosition));
 float v=s/5.*t1*uPow*uDen*face*near;v=v/(1.+v*2.2);if(v<.002)discard;gl_FragColor=vec4(vC*v,1.);}`;
const RAIN_V=`
attribute vec4 aS;uniform float uT,uRain,uW;uniform vec3 uCam,uCol;uniform vec4 uLp[${NL}];uniform vec4 uHp[${NH}];uniform vec4 uHd[${NH}];
varying vec3 vC;varying vec2 vU;
void main(){vec3 box=vec3(36.,20.,36.),v=vec3(2.2,-19.,.9)*(.85+.3*aS.w);
 vec3 r=mod(aS.xyz*box+v*uT-uCam+box*.5,box)-box*.5+uCam;float len=length((r-uCam).xz),far=1.-smoothstep(12.,18.,len);
 vec3 dir=normalize(v),side=normalize(cross(dir,uCam-r));
 // ближе к глазу струя тоньше, вдали — не тоньше точки экрана
 float w=max(.0045,len*uW);vec3 p=r+dir*(position.y-.5)*(.55+.5*aS.w)+side*position.x*w;
 vec3 c=uCol;for(int i=0;i<${NL};i++){vec3 q=r-uLp[i].xyz;float d2=dot(q,q),cone=smoothstep(.42,.8,-q.y/sqrt(d2+.01));c+=vec3(1.,.72,.42)*uLp[i].w*1.5*cone/(1.+d2*.05);}
 for(int i=0;i<${NH};i++){vec3 q=r-uHp[i].xyz;float l=length(q)+.01,cone=smoothstep(.86,.97,dot(q,uHd[i].xyz)/l);c+=vec3(1.,.9,.74)*uHp[i].w*cone/(1.+l*.12);}
 float keep=step(fract(aS.w*7.31),uRain);vC=c*far*keep*smoothstep(.3,1.6,length(r-uCam))*step(.02,r.y)*min(1.,.0045/w+.35);vU=position.xy;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(keep<.5||far<.01)gl_Position=vec4(2.,2.,2.,1.);}`;
const RAIN_F=`varying vec3 vC;varying vec2 vU;void main(){float a=(1.-abs(vU.x))*smoothstep(0.,.35,vU.y)*smoothstep(1.,.6,vU.y);gl_FragColor=vec4(min(vC,vec3(1.1))*a,1.);}`;
const DROP_V=`
attribute vec4 aS;uniform float uT,uRain;uniform vec3 uCam,uCol;uniform vec4 uLp[${NL}];varying vec2 vU;varying vec3 vC;varying float vK;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){float t=uT*(2.2+aS.w)+aS.z*17.,n=floor(t);vK=fract(t);float box=30.;
 vec2 g=vec2(h(aS.x*91.7+n*1.31),h(aS.y*57.3+n*2.17))*box;vec2 r=mod(g-uCam.xz+box*.5,box)-box*.5+uCam.xz;
 float d=distance(r,uCam.xz),s=(.05+.09*aS.w)*(.25+vK);vec3 p=vec3(r.x+position.x*s,.035,r.y+(position.y*2.-1.)*s);
 vec3 c=uCol*1.2;for(int i=0;i<${NL};i++){vec3 q=p-uLp[i].xyz;c+=vec3(1.,.72,.42)*uLp[i].w*.8/(1.+dot(q,q)*.05);}
 float ok=step(aS.z,uRain)*(1.-smoothstep(9.,15.,d));vC=c*ok*(1.-vK);vU=position.xy;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(ok<.01)gl_Position=vec4(2.,2.,2.,1.);}`;
const DROP_F=`varying vec2 vU;varying vec3 vC;varying float vK;void main(){float l=length(vec2(vU.x,vU.y*2.-1.)),w=(l-.78)*7.;float a=exp(-w*w)*.8+(1.-smoothstep(0.,.35,l))*step(vK,.3);if(a<.02)discard;gl_FragColor=vec4(min(vC,vec3(.7))*a,1.);}`;

export function buildStorm5(ctx){
  const {THREE,scene,camera,renderer,lamps,heads,lampK,day,rain,time,flat,oldRain,final,groundY}=ctx;
  const add={transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,toneMapped:false};
  const group=new THREE.Group();group.name='Stage5';group.visible=false;scene.add(group);
  const NB=14; // сколько фонарей одновременно с лучом
  const cone=(n,name,face)=>{const c=new THREE.CylinderGeometry(1,.0001,1,20,1,true);c.translate(0,.5,0);
    const g=new THREE.InstancedBufferGeometry();g.index=c.index;g.setAttribute('position',c.attributes.position);
    for(const [k,s] of [['aA',4],['aD',4],['aC',3]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);}g.instanceCount=n;
    const m=new THREE.ShaderMaterial({...add,vertexShader:BEAM_V,fragmentShader:BEAM_F,side:THREE.FrontSide,uniforms:{uT:{value:0},uPow:{value:0},uDen:{value:1},uFace:{value:face}}});
    const o=new THREE.Mesh(g,m);o.name=name;o.frustumCulled=false;o.renderOrder=3;group.add(o);return o;};
  const LB=cone(NB,'Stage5:lamp-beams',0),HB=cone(NH,'Stage5:head-beams',1);
  const lp=Array.from({length:NL},()=>new THREE.Vector4()),hp=Array.from({length:NH},()=>new THREE.Vector4()),hd=Array.from({length:NH},()=>new THREE.Vector4());
  const U={uT:{value:0},uRain:{value:0},uW:{value:.001},uCam:{value:new THREE.Vector3()},uCol:{value:new THREE.Color()},uLp:{value:lp},uHp:{value:hp},uHd:{value:hd}};
  const quads=(n,name,vs,fs,y0)=>{const g=new THREE.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,y0,0,1,y0,0,1,1,0,-1,1,0]),3));
    const s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=Math.random();g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;
    const o=new THREE.Mesh(g,new THREE.ShaderMaterial({...add,side:THREE.DoubleSide,vertexShader:vs,fragmentShader:fs,uniforms:U}));o.name=name;o.frustumCulled=false;o.renderOrder=5;group.add(o);return o;};
  const R=quads(7500,'Stage5:rain',RAIN_V,RAIN_F,0),S=quads(420,'Stage5:splashes',DROP_V,DROP_F,0);
  const own=new Map();let on=false,pick=0,list=[];const F=new THREE.Vector3();
  const api={group,get on(){return on;},hide:[group],
    setOn(v){on=v;group.visible=v;if(!v){const u=final()?.uniforms?.uLens;if(u)u.value=0;}},
    /* зовётся после погоды, прямо перед кадром */
    tick(dt){if(!on)return;const c=camera.position,k=lampK(),r=rain(),T=time();
      pick-=dt;if(pick<=0){pick=.3;list=lamps().filter(p=>p.t<0).map(p=>[p,(p.x-c.x)**2+(p.z-c.z)**2]).filter(e=>e[1]<75*75).sort((a,b)=>a[1]-b[1]).slice(0,NB).map(e=>e[0]);
        for(const p of list)if(!own.has(p))own.set(p,0);}
      // яркость каждого луча растёт и гаснет плавно, даже когда список меняется
      const A=LB.geometry.attributes;let i=0;const on2=new Set(list);
      for(const [p,v] of own){const to=on2.has(p)&&k>.03?1:0,n=v+(to-v)*Math.min(1,dt*2.5);if(!to&&n<.01){own.delete(p);continue;}own.set(p,n);
        if(i>=NB)continue;const y=(p.y||7.3)-.12,gy=groundY(p.x,p.z),d=Math.hypot(p.x-c.x,p.z-c.z),f=n*(1-Math.min(1,Math.max(0,(d-50)/25)));
        A.aA.setXYZW(i,p.x,y,p.z,Math.max(2,y-gy));A.aD.setXYZW(i,0,-1,0,.62);A.aC.setXYZ(i,f,f*.62,f*.30);i++;}
      const nb=i;for(;i<NB;i++)A.aC.setXYZ(i,0,0,0);for(const q of ['aA','aD','aC'])A[q].needsUpdate=true;
      LB.visible=nb>0&&k>.03;LB.material.uniforms.uT.value=T;LB.material.uniforms.uPow.value=k;LB.material.uniforms.uDen.value=.16+.03*r;
      const B=HB.geometry.attributes;let any=false;
      heads.forEach((L,j)=>{const e=Math.min(1,L.intensity/170)*k;F.copy(L.target.position).sub(L.position).normalize();any=any||e>.02;
        B.aA.setXYZW(j,L.position.x,L.position.y,L.position.z,17);B.aD.setXYZW(j,F.x,F.y,F.z,.20);B.aC.setXYZ(j,e,e*.86,e*.66);
        hp[j].set(L.position.x,L.position.y,L.position.z,1.5*e);hd[j].set(F.x,F.y,F.z,0);});
      for(const q of ['aA','aD','aC'])B[q].needsUpdate=true;HB.visible=any;HB.material.uniforms.uT.value=T;HB.material.uniforms.uPow.value=1;HB.material.uniforms.uDen.value=.06+.03*r;
      for(let j=0;j<NL;j++){const p=list[j];if(p)lp[j].set(p.x,p.y||7.3,p.z,1.15*k*(own.get(p)||0));else lp[j].w=0;}
      const dd=day();U.uT.value=T;U.uRain.value=r;U.uCam.value.copy(c);U.uCol.value.setRGB(.085+.26*dd,.095+.28*dd,.125+.30*dd);
      U.uW.value=.75*Math.tan(camera.fov*Math.PI/360)*2/Math.max(300,renderer.domElement.height);
      R.visible=r>.01;S.visible=r>.05&&flat;oldRain.visible=false;
      const u=final()?.uniforms;if(u?.uLens){u.uLens.value+=((r>.3?r:0)-u.uLens.value)*Math.min(1,dt*.8);u.uLensT.value=T;u.uAsp.value=camera.aspect;}}};
  return api;}
