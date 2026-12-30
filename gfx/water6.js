/* ===== Вода (0.45): река в городе =====
   Две волны разного размера, у острого угла видно отражение (берётся из зеркала ступени 3),
   сверху — глубину. У берега светлее и пена, на солнце блики. Без зеркала отражается небо. */
export function buildWater6({THREE,mesh,mirror,time,zone}){
  const m=mesh.material,U=Object.assign({uW6T:time,uW6Z:{value:new THREE.Vector2(zone[0],zone[1])}},mirror||{});
  m.color.set(0x0a2a30);m.roughness=.16;m.metalness=0;m.envMapIntensity=1;m.normalMap=mesh.material.normalMap;
  const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){prev&&prev.call(this,sh,r);Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW6;').replace('#include <project_vertex>','#include <project_vertex>\nvW6=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW6;uniform float uW6T;uniform vec2 uW6Z;vec3 w6n;float w6s,w6f;${mirror?'uniform sampler2D uG3T;uniform mat4 uG3M;uniform float uG3K;':''}
float w6h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float w6v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(w6h(i),w6h(i+vec2(1,0)),f.x),mix(w6h(i+vec2(0,1)),w6h(i+1.),f.x),f.y);}
// высота волны: течение вдоль реки и встречная рябь
float w6(vec2 p){float t=uW6T;return w6v(p*.16+vec2(t*.10,t*.03))*1.5+w6v(p*.43+vec2(-t*.17,t*.12))*.62+w6v(p*1.15+vec2(t*.38,-t*.21))*.22+w6v(p*2.9+vec2(-t*.6,t*.45))*.075;}`)
     .replace('#include <map_fragment>',`float w6d=distance(vW6,cameraPosition),e=.06+w6d*.004;float h0=w6(vW6.xz);w6n=normalize(vec3(h0-w6(vW6.xz+vec2(e,0.)),e/.42,h0-w6(vW6.xz+vec2(0.,e))));
 w6n=normalize(mix(w6n,vec3(0.,1.,0.),smoothstep(25.,190.,w6d)*.78));
 float sh6=min(vW6.z-uW6Z.x,uW6Z.y-vW6.z);w6s=1.-smoothstep(.5,8.,sh6);
 w6f=smoothstep(.62,.95,w6v(vW6.xz*1.7+uW6T*.25)*.6+w6v(vW6.xz*4.3-uW6T*.3)*.4+(1.-smoothstep(.0,1.7,sh6))*.45)*(1.-smoothstep(.8,2.6,sh6));
 diffuseColor.rgb=mix(vec3(.005,.019,.024),vec3(.020,.046,.040),clamp(w6s*.8+(h0-1.2)*.16,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.47,.47),w6f*.55);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.13,.7,w6f);')
     .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(w6n,0.)).xyz);')
     .replace('#include <opaque_fragment>',`${mirror?`if(uG3K>.5){vec3 V=normalize(cameraPosition-vW6);float F=.03+.97*pow(1.-clamp(dot(V,w6n),0.,1.),4.2);
  // точка воды поднимается по лучу взгляда до плоскости зеркала (y=0), волна сдвигает отражение
  vec3 q=vW6+V*(-vW6.y/max(V.y,.05));q=mix(q,vW6,step(12.,distance(q,vW6)));vec4 c=uG3M*vec4(q,1.);vec2 uv=c.xy/c.w+w6n.xz*vec2(.10,.17)/(1.+w6d*.006);
  vec3 R=vec3(0.);for(int i=0;i<4;i++)R+=min(texture2D(uG3T,clamp(uv+vec2(0.,(float(i)-1.5)*.011),.003,.997)).rgb,vec3(4.));R*=.25;
  outgoingLight=mix(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,R*vec3(.86,.95,.97),clamp(F,0.,.92)*(1.-w6f*.7))+min(reflectedLight.directSpecular,vec3(2.2));}`:''}
 #include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'water6'+(mirror?1:0);m.needsUpdate=true;}
