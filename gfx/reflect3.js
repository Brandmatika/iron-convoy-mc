/* ===== Ступень 3 · мокрая дорога, лужи с кругами, отражение улицы в хроме =====
   Камера отражается относительно плоскости дороги (y=0) и рисует сцену в свою текстуру.
   В лужах отражение чёткое, на мокром асфальте вытянуто по вертикали, у острого угла сильнее.
   Кузова и хром получают кубическую карту вокруг игрока: одна грань раз в несколько кадров. */
const DECL=`
uniform sampler2D uG3T;uniform mat4 uG3M;uniform float uG3K,uG3Rain,uG3Time;
float g3h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float g3n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g3h(i),g3h(i+vec2(1,0)),f.x),mix(g3h(i+vec2(0,1)),g3h(i+1.),f.x),f.y);}
// круги от капель: в каждой клетке своя капля со своей фазой
vec2 g3drop(vec2 p,float s){vec2 g=p*s,c=floor(g),r=vec2(0.);float h=g3h(c),t=uG3Time*(.9+.5*h)+h*9.,n=floor(t);t=fract(t);
 if(g3h(c+n*1.7)>uG3Rain*.95)return r;vec2 d=fract(g)-vec2(.3)-.4*vec2(g3h(c+n),g3h(c+n+7.));float l=length(d),w=(l-t*.36)*46.;
 return d/max(l,.001)*sin(w)*exp(-w*w*.09)*(1.-t);}
`;
const PUDDLE=`
float g3P=0.,g3C=clamp(normalize(cameraPosition-vWP).y,0.,1.),g3F=smoothstep(.02,.4,uWet)*uG3K;
{float n=g3n(vWP.xz*.075+3.)*.62+g3n(vWP.xz*.31)*.28+g3n(vWP.xz*1.3)*.10;vec2 q=abs(mod(vWP.xz,60.)-30.);float gut=smoothstep(6.3,7.8,min(q.x,q.y))*step(min(q.x,q.y),8.)*.09;
 float th=mix(.70,.50,clamp(uWet,0.,1.));g3P=smoothstep(th,th+.035,n+gut)*g3F;
 diffuseColor.rgb*=mix(1.,.86,g3F*uWet)*mix(1.,.45,g3P);}
`;
const MIX=`
if(g3F>.001){vec4 c=uG3M*vec4(vWP,1.);vec2 uv=c.xy/c.w;float gz=1.-g3C,dist=distance(vWP,cameraPosition);
 vec2 rp=vec2(0.);if(uG3Rain>.03&&dist<26.)rp=(g3drop(vWP.xz,2.3)+g3drop(vWP.xz+11.7,3.9)*.7)*(1.-smoothstep(12.,26.,dist));
 vec2 wv=(vec2(g3n(vWP.xz*2.1+uG3Time*.35),g3n(vWP.xz*2.1+9.-uG3Time*.3))-.5)*.006*(.4+uG3Rain);
 vec3 sharp=min(texture2D(uG3T,clamp(uv+wv+rp*.022,.002,.998)).rgb,vec3(5.));
 vec3 soft=vec3(0.);if(g3P<.98){float j=g3h(gl_FragCoord.xy)-.5,g=(g3n(vWP.xz*7.)-.5)*.012,sw=0.;for(int i=0;i<8;i++){float t=(float(i)+.5+j)/8.*2.-1.,w=1.-t*t*.75;soft+=min(texture2D(uG3T,clamp(uv+vec2(g+t*.003,t*.095+.012),.002,.998)).rgb,vec3(3.5))*w;sw+=w;}soft/=sw;}
 float kp=.09+.86*pow(gz,3.2),ka=(.05+.60*pow(gz,3.2))*clamp(uWet*1.35,0.,1.)*(.55+.45*g3n(vWP.xz*3.3));
 float ed=smoothstep(0.,.04,uv.x)*smoothstep(1.,.96,uv.x)*smoothstep(1.,.95,uv.y);
 float k=mix(ka,kp,g3P)*g3F*mix(.35,1.,ed);outgoingLight=outgoingLight*(1.-k)+mix(soft,sharp,g3P)*k;
 outgoingLight+=vec3(.05,.055,.06)*max(rp.x+rp.y,0.)*g3P*.6;}
`;
export function buildReflect3(ctx){
  const {THREE,renderer,scene,camera,roads,side,planar,hide,hero,bodies,time,wet,rain}=ctx;
  const black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
  const U={uG3T:{value:black},uG3M:{value:new THREE.Matrix4()},uG3K:{value:0},uG3Rain:{value:0},uG3Time:{value:0}};
  let on=false,rt=null,tick=0,ms=0,slow=0;const mats=[];
  const patch=(m,kind,un,fn)=>{if(!m)return;mats.push(m);const prev=m.onBeforeCompile,key=m.customProgramCacheKey;
    m.onBeforeCompile=function(sh,r){prev.call(this,sh,r);Object.assign(sh.uniforms,un);if(on)fn(sh);};
    m.customProgramCacheKey=function(){return key.call(this)+(on?'|g3:'+kind:'');};};
  const sw=(sh,a,b)=>{if(!sh.fragmentShader.includes(a)){console.warn('ступень 3: в шейдере нет '+a);return;}sh.fragmentShader=sh.fragmentShader.replace(a,()=>b);};
  // плоское зеркало верно только на ровной дороге: в горах остаётся отражение неба
  if(planar)for(const m of roads)patch(m,'road',U,sh=>{sw(sh,'void main() {',DECL+'void main() {');
    sw(sh,'#include <color_fragment>',PUDDLE+'#include <color_fragment>');
    sw(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,g3P);');
    sw(sh,'#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=1.-.9*g3F;reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(1.0,.25,g3P)));');
    sw(sh,'#include <opaque_fragment>',MIX+'#include <opaque_fragment>');});
  patch(side,'side',{uWet:wet},sh=>{sw(sh,'void main() {','uniform float uWet;void main() {');
    sw(sh,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(g2Up>.5){diffuseColor.rgb*=mix(1.,.66,uWet);roughnessFactor=mix(roughnessFactor,.42,uWet*.8);}');});

  /* --- зеркальный проход --- */
  const mc=new THREE.PerspectiveCamera(),plane=new THREE.Plane(),cp=new THREE.Vector4(),q=new THREE.Vector4(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),S=new THREE.Matrix4().makeScale(1,-1,1);
  const hidden=[];const withHidden=(list,fn)=>{hidden.length=0;for(const o of list)if(o&&o.visible){o.visible=false;hidden.push(o);}const sh=renderer.shadowMap.autoUpdate,t=renderer.getRenderTarget(),tm=renderer.toneMapping;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.NoToneMapping;try{fn();}finally{renderer.shadowMap.autoUpdate=sh;renderer.toneMapping=tm;renderer.setRenderTarget(t);for(const o of hidden)o.visible=true;}};
  const P=new THREE.Vector3(),D=new THREE.Vector3(),UPV=new THREE.Vector3();
  /* мелочь, которую в луже не разглядеть (глаза, дальние детали), зеркало пропускает: список обновляется раз в полсекунды */
  let tiny=[],tinyAt=-1;const C=new THREE.Vector3();
  function small(full){if(!full&&tick-tinyAt<30&&tinyAt>=0)return tiny;tinyAt=tick;tiny=[];const c=camera.position;
    scene.traverseVisible(o=>{if(o.children.length||!(o.isMesh||o.isSprite)||o.isInstancedMesh)return;
      if(o.isSprite||/^(Eyes|Eyebrows)/.test(o.name)||/tail-socket|corner-shade|:hair-cap/.test(o.name)){tiny.push(o);return;}
      const g=o.geometry;if(!g)return;if(!g.boundingSphere)g.computeBoundingSphere();const b=g.boundingSphere;C.copy(b.center).applyMatrix4(o.matrixWorld);
      const d=C.distanceTo(c),R=b.radius*o.matrixWorld.getMaxScaleOnAxis();if(R<d*.035||d-R>115)tiny.push(o);});return tiny;}
  function mirror(full){const w=Math.max(64,renderer.domElement.width*(slow?.3:.44)|0),h=Math.max(64,renderer.domElement.height*(slow?.3:.44)|0);
    if(!rt)rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:0});else if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    // отражённая камера: точка, взгляд и «верх» зеркалятся по y
    camera.getWorldPosition(P);camera.getWorldDirection(D);UPV.set(0,1,0).applyQuaternion(camera.quaternion);
    mc.position.set(P.x,-P.y,P.z);mc.up.set(-UPV.x,UPV.y,-UPV.z);mc.lookAt(P.x+D.x,-P.y-D.y,P.z+D.z);
    mc.fov=camera.fov;mc.aspect=camera.aspect;mc.near=camera.near;mc.far=115;mc.updateProjectionMatrix();mc.updateMatrixWorld(true);
    U.uG3M.value.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    // ближняя плоскость отсечения = дорога: то, что ниже неё, в отражение не попадает
    plane.set(UPV.set(0,1,0),.02).applyMatrix4(mc.matrixWorldInverse);cp.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);const e=mc.projectionMatrix.elements;
    q.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
    U.uG3T.value=black;withHidden([...hide(),...small(full)],()=>{renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,mc);});U.uG3T.value=rt.texture;}

  /* --- кубическая карта вокруг игрока --- */
  const crt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:false}),cc=new THREE.CubeCamera(.4,70,crt);let face=0,ready=false;
  function cube(){const H=hero();if(!H)return;if(face===0){cc.position.set(H.x,(H.y||0)+.85,H.z);cc.updateMatrixWorld(true);}
    if(cc.coordinateSystem!==renderer.coordinateSystem){cc.coordinateSystem=renderer.coordinateSystem;cc.updateCoordinateSystem();cc.updateMatrixWorld(true);}
    withHidden([...hide(),...tiny,H.root],()=>{renderer.setRenderTarget(crt,face);renderer.clear();renderer.render(scene,cc.children[face]);});
    if(++face>5){face=0;crt.texture.needsPMREMUpdate=true;ready=true;}}
  const own=new WeakMap();
  function env(){for(const m of bodies())if(on&&ready){if(m.envMap!==crt.texture){own.set(m,m.envMapIntensity);m.envMap=crt.texture;m.envMapIntensity*=.9;m.needsUpdate=true;}}
    else if(m.envMap===crt.texture){m.envMap=null;m.envMapIntensity=own.get(m)??1;m.needsUpdate=true;}}

  return {U,get ms(){return ms;},get on(){return on;},base:0,
    setOn(v){if(v===on)return;on=v;this.base=v?.45:0;U.uG3K.value=v?1:0;for(const m of mats)m.needsUpdate=true;env();},
    reset(){rt?.dispose();rt=null;face=0;ready=false;env();},
    /* вызывается перед основным кадром; full — сразу всё (для снимков) */
    frame(dt,full){if(!on)return;const t0=performance.now();tick++;U.uG3Time.value=time();U.uG3Rain.value=rain();
      // зеркало рисуется каждый кадр, иначе отражение отстаёт; если кадр длиннее 21 мс — зеркало меньше
      if(dt>0&&dt<.5){this.avg=(this.avg??dt)*.96+dt*.04;if(this.avg>.021)slow=1;else if(this.avg<.0172)slow=0;}
      if(planar&&wet.value>.02&&(full||tick>2))mirror(full); // первые кадры ждём карту теней
      if(full)do cube();while(face);else if(tick%12===0)cube();
      if(full||tick%30===0)env();ms=ms*.95+(performance.now()-t0)*.05;}};}
