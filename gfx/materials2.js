/* ===== Ступень 2 · фото-материалы, окна с глубиной, износ дороги, грязь и царапины =====
   Шейдеры меняются только при включённой ступени: на 0 и 1 каждый материал собирается
   ровно из прежнего кода. Узор домов, тротуаров и дорог привязан к мировым координатам,
   узор байков и машин — к координатам кузова (атрибут aG2), поэтому на ходу не плавает.
   Фото: Poly Haven, CC0. */
const NOISE=`
float g2h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float g2n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g2h(i),g2h(i+vec2(1,0)),f.x),mix(g2h(i+vec2(0,1)),g2h(i+1.),f.x),f.y);}
vec3 g2room(vec3 seed){float k=g2h(seed.xy+seed.z);return k<.3?vec3(.62,.50,.36):k<.55?vec3(.50,.54,.50):k<.8?vec3(.58,.44,.38):vec3(.46,.50,.60);}
`;
const VTX_DECL='varying vec3 vG2P;varying vec3 vG2N;\n';
const VTX_BODY=`#include <project_vertex>
{vec4 g2w=vec4(transformed,1.);vec3 g2nn=objectNormal;
#ifdef USE_INSTANCING
g2w=instanceMatrix*g2w;g2nn=mat3(instanceMatrix)*g2nn;
#endif
vG2P=(modelMatrix*g2w).xyz;vG2N=mat3(modelMatrix)*g2nn;}`;
const once=(s,a,b)=>{if(!s.includes(a)){console.warn('ступень 2: в шейдере нет '+a);return s;}return s.replace(a,()=>b);};

/* ---------- дома: фото стены и комната за стеклом ---------- */
const FACADE_MAP=`#include <map_fragment>
vec3 g2E=vec3(0.);float g2G=0.,g2R=.92;
{vec3 N=normalize(vG2N),Tn=normalize(cross(vec3(0.,1.,0.),N)),V=vG2P-cameraPosition;
 vec2 cc=vMapUv*vec2(4.,8.),ci=floor(cc),pm=(cc-ci)*4.;float far=smoothstep(60.,150.,length(V));
 vec3 ph=texture2D(uPh,vMapUv*uRep).rgb;float L=dot(ph,vec3(.3,.59,.11))/uAvg;
 vec3 wall=uBase*clamp(L,.35,2.);
 if(uBrick>.5){float mx=max(ph.r,max(ph.g,ph.b)),mn=min(ph.r,min(ph.g,ph.b)),mort=smoothstep(.78,.5,(mx-mn)/max(mx,.001));wall=mix(wall,(uBase*.5+vec3(.11,.105,.095))*clamp(L,.4,1.6),mort*.65);}
 wall*=.86+.28*g2n(vec2(dot(vG2P,Tn),vG2P.y)*.33);
 vec2 a=vec2(2.-uWin.x,uWin.y),b=vec2(2.+uWin.x,uWin.z);
 // потёки под подоконником и тёмный низ стены
 float under=step(a.x,pm.x)*step(pm.x,b.x)*(1.-smoothstep(0.,a.y,a.y-pm.y))*step(pm.y,a.y);
 wall*=1.-.30*under*g2n(vec2(pm.x*7.+ci.x*3.,pm.y*.8+ci.y));
 wall*=1.-.5*exp(-max(vG2P.y-.3,0.)*1.5);
 if(uBrick>.5){
  if(pm.x>a.x-.12&&pm.x<b.x+.12&&pm.y>a.y-.16&&pm.y<=a.y)wall=vec3(.20,.19,.165)*(.8+.3*g2n(vG2P.xz*9.+vG2P.y*5.));
  if(pm.x>a.x-.12&&pm.x<b.x+.12&&pm.y>b.y&&pm.y<b.y+.2)wall*=.62;}
 vec2 aa=max(fwidth(cc)*4.,vec2(.002));
 vec2 ed=smoothstep(a-aa,a+aa,pm)*(1.-smoothstep(b-aa,b+aa,pm));float win=ed.x*ed.y;
 if(win>.001){
  float vz=max(-dot(V,N),.02);vec2 s=vec2(dot(V,Tn),V.y)/vz;
  float seed=floor(dot(vG2P,N)*.37+.123)+N.x*7.+N.z*13.;vec3 id=vec3(ci+vec2(seed*3.1,seed*1.7),seed);
  float h1=g2h(id.xy+.31),h2=g2h(id.xy+5.7),h3=g2h(id.xy+11.3);
  float R=mix(uWin.w,0.,far);vec2 q=pm+s*R;vec3 col;float g=0.;
  if(q.x<a.x||q.x>b.x||q.y<a.y||q.y>b.y){ // откос: стекло утоплено в стену
   col=wall*(q.y<a.y?.95:q.y>b.y?.30:.5);}
  else{
   vec2 c=(a+b)*.5;float fr=mix(.055,.03,far),bd=min(min(q.x-a.x,b.x-q.x),min(q.y-a.y,b.y-q.y));
   if(uVult>.5&&h3<.22){col=vec3(.20,.13,.08)*(.6+.7*g2n(vec2(q.x*2.,q.y*30.)));if(fract(q.y*2.6)<.06)col*=.25;}
   else if(bd<fr||abs(q.x-c.x)<fr*.55||abs(q.y-(a.y+(b.y-a.y)*.62))<fr*.5)col=uBrick>.5?vec3(.20,.19,.17):vec3(.035,.037,.042);
   else{
    g=1.;bool lit=h1<uLit+uNight.y;vec3 room=g2room(id);float cur=0.;
    float t=4.;int face=0;
    float tx=((s.x>0.?3.96:.04)-q.x)/(abs(s.x)<1e-4?1e-4:s.x);if(tx<t){t=tx;face=1;}
    float ty=((s.y>0.?3.75:.1)-q.y)/(abs(s.y)<1e-4?1e-4:s.y);if(ty<t){t=ty;face=s.y>0.?2:3;}
    vec3 hp=vec3(q+s*t,t),rc=room;
    if(face==2)rc=vec3(.66,.63,.58);else if(face==3)rc=vec3(.22,.15,.10)*(.8+.3*step(.5,fract(hp.z*3.)));
    else if(face==0){vec2 w=hp.xy-vec2(.6+2.*h2,0.);
     if(w.x>0.&&w.x<1.&&hp.y<2.3)rc*=.32;                       // шкаф или дверь
     else if(abs(hp.x-(3.3-2.*h2))<.38&&abs(hp.y-2.1)<.27)rc=mix(vec3(.12,.2,.28),vec3(.5,.25,.12),h3);} // картина
    // мебель на середине комнаты
    {vec2 m=q+s*1.9;if(1.9<t&&m.y<.95+.5*h3&&m.x>.5+1.2*h2&&m.x<2.+1.4*h2)rc=vec3(.16,.11,.09)*(.7+h3);}
    float lamp=1./(1.+dot(hp-vec3(2.,3.5,2.),hp-vec3(2.,3.5,2.))*.16);rc*=.35+1.1*lamp;
    if(h2<.45){float cw=(b.x-a.x)*(.16+.22*h3);if(q.x-a.x<cw||b.x-q.x<cw)cur=1.;}
    else if(h2>.86)cur=1.;else if(h2>.68&&q.y>b.y-(b.y-a.y)*(.25+.5*h3))cur=2.;
    if(cur>.5)rc=(cur>1.5?vec3(.55,.52,.45)*(.7+.3*step(.25,fract(q.y*11.))):mix(vec3(.42,.16,.11),vec3(.5,.45,.36),step(.4,h3))*(.72+.28*sin(q.x*42.)))*.75;
    vec3 warm=h3<.14?vec3(.62,.80,1.):h3<.6?vec3(1.,.74,.42):vec3(1.,.86,.62);
    if(lit)g2E=rc*warm*(cur>.5?.8:1.25)*(.55+.6*h2)*mix(1.,uNight.x*(.55+.9*h3),step(1.01,uNight.x));
    col=rc*(lit?.12:.10);g2R=.07;}
  }
  wall=mix(wall,col,win);g2E*=win;g2G=g*win;}
 diffuseColor.rgb=wall*diffuse;}`;

/* ---------- витрины ступени 1: магазин за стеклом ---------- */
const SHOP_MAP=`#include <map_fragment>
vec3 g2E=vec3(0.);
{vec3 N=normalize(vG2N),Tn=normalize(cross(vec3(0.,1.,0.),N)),V=vG2P-cameraPosition;float vz=max(-dot(V,N),.02);
 vec2 s=vec2(dot(V,Tn),V.y)/vz,q=vG2L;float id=g2h(floor(vG2O.xz*3.)+.5),D=3.1;vec3 rc=g2room(vec3(id*91.,id*37.,id));
 float t=D;int face=0;
 float tx=((s.x>0.?1.55:-1.55)-q.x)/(abs(s.x)<1e-4?1e-4:s.x);if(tx<t){t=tx;face=1;}
 float ty=((s.y>0.?2.95:.02)-q.y)/(abs(s.y)<1e-4?1e-4:s.y);if(ty<t){t=ty;face=s.y>0.?2:3;}
 vec3 hp=vec3(q+s*t,t);
 if(face==2){rc=vec3(.6);if(abs(hp.z-1.5)<.12&&abs(hp.x)<1.1)rc=vec3(2.6);}
 else if(face==3){rc=mix(vec3(.30,.29,.27),vec3(.16,.15,.15),step(.5,fract((floor(hp.x*2.)+floor(hp.z*2.))*.5)));}
 else{float ax=face==0?hp.x:hp.z;float row=floor(hp.y/.55),fy=fract(hp.y/.55),cell=floor(ax*5.+row*.37),fx=fract(ax*5.+row*.37),k=g2h(vec2(cell,row)+id*50.);
  if(row<5.){if(fy<.08)rc=vec3(.25,.2,.15);else if(fy<.35+.5*k&&fx>.08&&fx<.92&&k>.12)rc=mix(vec3(.30+.3*k),.10+.5*vec3(g2h(vec2(k,1.)),g2h(vec2(k,2.)),g2h(vec2(k,3.))),.45);else rc*=.28;}}
 {vec2 m=q+s*1.3;if(t>1.3&&m.y<.95&&m.x>-1.2+id&&m.x<.5+id)rc=m.y>.88?vec3(.45,.38,.3):vec3(.2,.13,.09)*(.7+.4*step(.1,fract(m.x*3.)));}
 rc*=.45+.75/(1.+.18*dot(hp-vec3(0.,2.8,1.5),hp-vec3(0.,2.8,1.5)));
 float shop=g2h(floor(vG2O.xz/15.)+3.3),open=mix(.10,1.,step(.25,shop));vec3 lc=mix(vec3(1.,.80,.55),vec3(.82,.92,1.),step(.72,shop));
 g2E=rc*lc*open*.5*max(uWinK,.3)*uNight.z;diffuseColor.rgb=rc*.12;}`;

/* ---------- дорога ---------- */
const ROAD_MAP=city=>`#include <map_fragment>
float g2Ro=0.;
{vec2 p=vWP.xz;float gd=distance(vWP,cameraPosition),near=1.-smoothstep(25.,95.,gd),px=gd*.0016;vec3 c=diffuseColor.rgb;
 float n1=g2n(p*.19),n2=g2n(p*1.7),n3=g2n(p*6.3);
 c*=.74+.34*n1+.16*n2;c*=1.+(g2h(floor(p*46.))-.5)*.42*(1.-smoothstep(6.,20.,gd));
 // заплатки: свежий асфальт темнее, по краю битумный шов
 vec2 pc=floor(p/12.),ph=vec2(g2h(pc+.7),g2h(pc+3.1));
 if(g2h(pc+8.3)<.34){vec2 hs=vec2(1.+1.8*ph.x,.8+1.7*ph.y),d=abs(p-(pc+.5)*12.-(ph-.5)*5.)-hs;float sd=max(d.x,d.y)+(n3-.5)*.10,in_=1.-smoothstep(-px,px+.02,sd),seam=1.-smoothstep(.02+px,.07+px*2.,abs(sd));
  c=mix(c,c*vec3(.60,.60,.62),in_);c*=1.-.6*seam*near;g2Ro+=in_*.05-seam*.3*near;}
 // трещины: длинные и сетка
 vec2 w=p+vec2(g2n(p*.8),g2n(p*.8+17.))*1.5+(vec2(g2n(p*5.1),g2n(p*5.1+9.))-.5)*.34+(vec2(n3,g2n(p*17.))-.5)*.10;
 float m1=smoothstep(.44,.62,g2n(p*.055+5.)),m2=smoothstep(.62,.76,g2n(p*.09+31.));
 // толщина в метрах, одинаковая по всей длине: значение шума делим на его уклон
 float k1=g2n(w*.33)-.5,k2=g2n(w*1.5)-.5,wp=length(vec2(length(dFdx(p)),length(dFdy(p))))*.7+1e-5;
 float d1=abs(k1)*wp/(length(vec2(dFdx(k1),dFdy(k1)))+1e-5),d2=abs(k2)*wp/(length(vec2(dFdx(k2),dFdy(k2)))+1e-5);
 float c1=(1.-smoothstep(.008,.016+wp*.8,d1)),c2=(1.-smoothstep(.004,.010+wp*.8,d2))*.8;
 float cr=max(c1*m1,c2*m2*.8)*near;c*=1.-.72*cr;g2Ro+=cr*.25;
 // масляные пятна
 float oil=smoothstep(.80,.9,g2n(p*.42+9.)*.75+n2*.25);c*=1.-.35*oil;g2Ro-=oil*.22;
 ${city?`if(max(abs(p.x),abs(p.y))<212.&&(p.y<37.||p.y>83.)){
  vec2 q=mod(p,60.)-30.,l=abs(q);
  vec2 on=vec2(1.-step(8.,l.x),1.-step(8.,l.y));float cross_=on.x*on.y;
  for(int k=0;k<2;k++){float u=k==0?l.x:l.y,o=k==0?on.x:on.y;if(o<.5||cross_>.5)continue;
   float tr=exp(-pow((u-2.95)*1.9,2.))+exp(-pow((u-4.75)*1.9,2.));c*=1.-.17*tr;g2Ro-=.10*tr;
   c*=1.-.13*exp(-pow((u-3.85)*2.6,2.));
   c=mix(c,vec3(.034,.030,.025),smoothstep(6.9,8.,u)*(.35+.4*n2));}
  // стёртые зебры и стоп-линии
  vec2 xc=floor(p/60.);
  if(g2h(xc+2.2)>.3&&cross_<.5){float pt=0.;
   for(int k=0;k<2;k++){float u=k==0?l.x:l.y,v=k==0?l.y:l.x;if(u>7.3)continue;float e=.02+px*2.;
    float band=smoothstep(8.7-e,8.7+e,v)*(1.-smoothstep(11.7-e,11.7+e,v));
    float sw=abs(fract(u/1.1+.25)-.5)*1.1;pt=max(pt,band*(1.-smoothstep(.27-e,.27+e,sw)));
    float side=(k==0?1.:-1.)*q.x*q.y;if(side>0.)pt=max(pt,(1.-smoothstep(.18-e,.18+e,abs(v-13.1)))*step(.25,u));}
   float wear=smoothstep(.30,.62,n3*.45+n2*.35+g2n(p*17.)*.2+.10);c=mix(c,vec3(.25,.245,.23)*(.8+.3*n2),pt*wear*.85);g2Ro-=pt*wear*.12;}}`:''}
 diffuseColor.rgb=c;}`;

/* ---------- тротуар, бордюр, бетонные детали ---------- */
const SIDE_MAP=`#include <map_fragment>
vec3 g2Nw=normalize(vG2N);float g2R=.9,g2Up=step(.5,g2Nw.y);
{vec3 p=vG2P;float n=g2n(p.xz*.4),n2=g2n(p.xz*2.7);
 if(g2Up>.5){vec2 uv=vec2(p.x,-p.z)/2.7;vec3 ph=texture2D(uPh,uv).rgb,arm=texture2D(uArm,uv).rgb;ph=mix(vec3(dot(ph,vec3(.3,.59,.11))),ph,.45);
  vec3 c=ph*.92*(.72+.5*n)*mix(1.,arm.r,.8);g2R=clamp(arm.g+.1,.5,1.);
  c*=1.-.4*smoothstep(.72,.9,n2*.6+g2n(p.xz*.9+4.)*.4);
  vec2 g=p.xz*3.1,gi=floor(g);if(g2h(gi+1.7)>.955)c*=1.-.45*(1.-smoothstep(.10,.16,length(fract(g)-.3-.4*g2h(gi))));
  vec2 l=abs(p.xz-floor(p.xz/60.+.5)*60.);float e=22.-max(l.x,l.y);
  if(p.y<.34&&e>-.05&&e<.32&&max(abs(p.x),abs(p.z))<205.){float al=l.x>l.y?p.z:p.x;c=vec3(.235,.23,.22)*(.75+.4*g2n(vec2(al*3.,e*9.)));c*=1.-.65*(1.-smoothstep(.0,.03,abs(fract(al)-.5)-.0));if(e>.29)c*=.45;}
  diffuseColor.rgb=diffuse*c;}
 else{vec3 T=normalize(cross(vec3(0.,1.,0.),g2Nw)+vec3(1e-5,0.,0.));vec2 uv=vec2(dot(p,T),p.y)*.32;vec3 ph=texture2D(uWall,uv).rgb;
  diffuseColor.rgb=diffuse*ph*.55*(.7+.5*g2n(uv*3.));if(p.y<.31)diffuseColor.rgb*=.75+.5*smoothstep(0.,.3,p.y);}}`;

/* ---------- байки и машины: пыль, брызги, царапины ---------- */
const BODY_MAP=`#include <color_fragment>
float g2D=0.,g2S=0.;
if(vG2B.w>.5){vec3 b=vG2B.xyz;float wheel=step(1.5,vG2B.w);vec2 f=vec2(b.z+b.x*.37,b.y+b.x*.21);
 float n=g2n(f*4.3)*.6+g2n(f*13.)*.4;
 float low=1.-smoothstep(.12,uTop,b.y+(n-.5)*.42);
 float up=1.-smoothstep(uTop*.35,uTop*1.15,b.y),fine=g2n(f*vec2(58.,74.))*.55+g2n(f*133.)*.45;
 float spl=smoothstep(.66,.84,fine)*up*smoothstep(.25,.75,g2n(f*2.7+4.));       // мелкие брызги, гуще местами
 float run=smoothstep(.55,.9,g2n(vec2(f.x*34.,f.y*2.3)))*up;                     // потёки вниз
 g2D=mix(clamp(low*(.40+.30*fine)+spl*.30+run*.10,0.,.8),.05+.20*n+.06*fine,wheel);
 g2D*=uAmt;
 // царапины вдоль борта: тонкие, редкие, с обрывами
 float r1=g2n(vec2(b.z*1.7+3.,b.y*95.+b.z*11.)),r2=g2n(vec2(b.z*2.9+b.x*3.,b.y*130.-b.z*23.));
 g2S=(smoothstep(.90,.96,r1)*step(.60,g2n(f*1.9+2.))+smoothstep(.93,.97,r2)*step(.66,g2n(f*2.6+7.)))*(1.-wheel)*(1.-g2D)*.6;
 g2S=min(g2S,.6);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.125,.092)*(.7+.6*n),g2D);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.17),g2S);}`;

export function buildMaterials2(ctx){
  const {THREE,ltex,facades,roads,side,lot,dashes,shopGlass,buildings,scene,moon,winK}=ctx;
  const px=(r,g,b,srgb)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  const U={brick:{value:px(97,59,29,1)},wall:{value:px(141,134,112,1)},pav:{value:px(127,117,102,1)},pavN:{value:px(128,128,255)},pavA:{value:px(255,215,0)},asR:{value:px(200,200,200)}};
  const win={get value(){return winK();}},night={value:new THREE.Vector3(1,0,1)};// ступень 4: яркость окон, добавка горящих, яркость витрин
  let on=false,loaded=false;const mats=new Set(),bodies=new Set(),done=new WeakSet();
  /* обёртка материала: выключено — прежний код и прежний ключ программы */
  /* uniforms добавляются всегда: Three.js при возврате к готовой программе берёт набор последней сборки */
  const patch=(m,kind,un,fn)=>{if(!m||done.has(m))return;done.add(m);mats.add(m);const prev=m.onBeforeCompile,key=m.customProgramCacheKey;
    m.onBeforeCompile=function(sh,r){prev.call(this,sh,r);Object.assign(sh.uniforms,un);if(on)fn(sh);};
    m.customProgramCacheKey=function(){return key.call(this)+(on?'|g2:'+kind:'');};if(on)m.needsUpdate=true;};
  const world=(sh,extraV='',extraB='')=>{sh.vertexShader=VTX_DECL+extraV+once(sh.vertexShader,'#include <project_vertex>',VTX_BODY+extraB);};
  const frag=(sh,decl)=>{sh.fragmentShader=once(sh.fragmentShader,'#include <common>','#include <common>\n'+decl+NOISE);};
  const swap=(sh,a,b)=>{sh.fragmentShader=once(sh.fragmentShader,a,b);};

  for(const f of facades){const w=f.win,u={uPh:f.brick?U.brick:U.wall,uRep:{value:f.brick?new THREE.Vector2(8,16):new THREE.Vector2(5,10)},uAvg:{value:f.brick?.062:.236},
      uBase:{value:(c=>THREE.ColorManagement.enabled?c:c.convertSRGBToLinear())(new THREE.Color(f.base))},uBrick:{value:f.brick?1:0},uVult:{value:f.vult?1:0},uLit:{value:f.lit},
      uWin:{value:new THREE.Vector4(w.w/32*2,(1-(6+w.h)/32)*4,(1-6/32)*4,f.brick?.20:.09)},uNight:night};
    patch(f.m,'facade',u,sh=>{world(sh);
      frag(sh,VTX_DECL+'uniform sampler2D uPh;uniform vec2 uRep;uniform float uAvg,uBrick,uVult,uLit;uniform vec3 uBase;uniform vec4 uWin;uniform vec3 uNight;\n');
      swap(sh,'#include <map_fragment>',FACADE_MAP);
      swap(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,g2R,g2G);');
      swap(sh,'#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),g2G));');
      // солнце и фонари не дают на стекле яркого шара, отражается только небо
      swap(sh,'#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=1.-g2G;');
      swap(sh,'#include <emissivemap_fragment>','totalEmissiveRadiance*=g2E;');});}

  if(shopGlass)patch(shopGlass,'shop',{uWinK:win,uNight:night},sh=>{
    world(sh,'varying vec2 vG2L;varying vec3 vG2O;\n',`\nvG2L=position.xy;vG2O=vec3(0.);\n#ifdef USE_INSTANCING\nvG2O=instanceMatrix[3].xyz;\n#endif`);
    frag(sh,VTX_DECL+'varying vec2 vG2L;varying vec3 vG2O;uniform float uWinK;uniform vec3 uNight;\n');swap(sh,'#include <map_fragment>',SHOP_MAP);
    swap(sh,'#include <emissivemap_fragment>','totalEmissiveRadiance=g2E;');
    swap(sh,'#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=0.;');
    swap(sh,'#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=0.;');});

  for(const {m,city} of roads)patch(m,'road'+(city?1:0),{uAsR:U.asR},sh=>{
    frag(sh,'uniform sampler2D uAsR;\n');
    swap(sh,'#include <map_fragment>',ROAD_MAP(city));
    swap(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.55+.45*texture2D(uAsR,vWP.xz*.31).g+g2Ro,.3,1.);');});

  // парковки: вместо заливки одним цветом тот же асфальт с износом
  if(lot)patch(lot,'lot',{uAsR:U.asR},sh=>{world(sh);frag(sh,VTX_DECL+'#define vWP vG2P\nuniform sampler2D uAsR;\n');
    swap(sh,'#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=vec3(.040,.040,.044);\n'+ROAD_MAP(false).replace('#include <map_fragment>',''));
    swap(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.6+.4*texture2D(uAsR,vG2P.xz*.31).g+g2Ro,.35,1.);');});

  patch(side,'side',{uPh:U.pav,uNo:U.pavN,uArm:U.pavA,uWall:U.wall},sh=>{world(sh);
    frag(sh,VTX_DECL+'uniform sampler2D uPh,uNo,uArm,uWall;\n');swap(sh,'#include <map_fragment>',SIDE_MAP);
    swap(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=g2R;');
    swap(sh,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(g2Up>.5){vec3 t=texture2D(uNo,vec2(vG2P.x,-vG2P.z)/2.7).xyz*2.-1.;normal=normalize((viewMatrix*vec4(t.x*.8,max(t.z,.2),-t.y*.8,0.)).xyz);}`);});

  for(const m of dashes)patch(m,'dash',{},sh=>{world2(sh);
    sh.fragmentShader=once(sh.fragmentShader,'#include <common>','#include <common>\nvarying vec3 vG2P;\n'+NOISE);
    swap(sh,'#include <map_fragment>','#include <map_fragment>\n{float w=g2n(vG2P.xz*2.1)*.4+g2n(vG2P.xz*7.)*.35+g2n(vG2P.xz*19.)*.25;if(w<.40)discard;diffuseColor.rgb*=.62+.5*w;}');});
  function world2(sh){sh.vertexShader='varying vec3 vG2P;\n'+once(sh.vertexShader,'#include <project_vertex>',`#include <project_vertex>
{vec4 g2w=vec4(transformed,1.);
#ifdef USE_INSTANCING
g2w=instanceMatrix*g2w;
#endif
vG2P=(modelMatrix*g2w).xyz;}`);}

  /* транспорт: координаты кузова пишутся в вершины один раз на геометрию */
  const inv=new THREE.Matrix4(),mx=new THREE.Matrix4(),v=new THREE.Vector3();
  function vehicle(root,parts,wheels,top,amt=1){root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();const ws=new Set(wheels||[]);
    for(const part of parts)part&&part.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.material.isMeshStandardMaterial)return;
      const m=o.material;if(m.transparent||/lamp|lens/i.test(m.name))return;const g=o.geometry;
      if(!g.attributes.aG2){let wheel=false;for(let p=o;p&&p!==root;p=p.parent)if(ws.has(p))wheel=true;
        const P=g.attributes.position,a=new Float32Array(P.count*4);mx.multiplyMatrices(inv,o.matrixWorld);
        for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(!wheel)v.applyMatrix4(mx);a[i*4]=v.x;a[i*4+1]=v.y;a[i*4+2]=v.z;a[i*4+3]=wheel?2:1;}
        g.setAttribute('aG2',new THREE.BufferAttribute(a,4));}
      bodies.add(m);patch(m,'body',{uTop:{value:top},uAmt:{value:amt}},sh=>{
        sh.vertexShader='attribute vec4 aG2;varying vec4 vG2B;\n'+once(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvG2B=aG2;');
        frag(sh,'varying vec4 vG2B;uniform float uTop,uAmt;\n');swap(sh,'#include <color_fragment>',BODY_MAP);
        swap(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.95,g2D),.62,g2S);');
        swap(sh,'#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-.85*g2D;');});});}

  /* затенение в углах: мягкая тень на тротуаре у стен, одна сетка на город */
  const ao=(()=>{const P=[],C=[],I=[];const W=1.5,y=.318;for(const b of buildings){const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,k=P.length/3;
      for(const [o,a] of [[0,.55],[.35,.27],[W,0]])for(const [x,z] of [[x0-o,z0-o],[x1+o,z0-o],[x1+o,z1+o],[x0-o,z1+o]]){P.push(x,y,z);C.push(0,0,0,a);}
      for(let r=0;r<2;r++)for(let i=0;i<4;i++){const j=(i+1)%4,a=k+r*4+i,q=k+r*4+j;I.push(a,q,a+4,q,q+4,a+4);}}
    if(!I.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.name='Stage2:corner-shade';m.visible=false;scene.add(m);return m;})();

  function load(){if(loaded)return;loaded=true;const L=(n,k,srgb)=>ltex(n,t=>{if(!t)return;if(k==='pav'||k==='pavN')t.anisotropy=8;U[k].value=t;},srgb);
    L('red_bricks_04_diff','brick',true);L('concrete_wall_008_diff','wall',true);L('asphalt_rough','asR');
    L('concrete_pavement_diff','pav',true);L('concrete_pavement_nor','pavN');L('concrete_pavement_arm','pavA');}
  const rad=moon?moon.shadow.radius:1;
  return {mats,bodies,night,ao,vehicle,get on(){return on;},setOn(v){if(v===on)return;on=v;if(v)load();for(const m of mats)m.needsUpdate=true;if(ao)ao.visible=v;if(moon)moon.shadow.radius=v?2.2:rad;}};}
