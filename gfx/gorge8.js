/* ===== Туман в ущелье (0.49) =====
   Луч взгляда проходит 14 точек, плотность берётся из высоты над дорогой и плывущего шума.
   Глубина кадра известна, поэтому туман ложится между деревьями и склонами, а не поверх экрана.
   Половинный размер, один проход; рядом с байком прозрачно. Включается только на перевале. */
export function buildGorge8({THREE,renderer,camera,composer,time,state,road}){
  const mkD=()=>{const d=new THREE.DepthTexture(4,4);d.type=THREE.UnsignedIntType;return d;};
  for(const t of [composer.renderTarget1,composer.renderTarget2]){t.depthTexture=mkD();t.dispose();}
  const N=128,nd=new Uint8Array(N*N*4);{let s=9;const R=()=>(s=(s*16807)%2147483647)/2147483647,g=[4,8,16,32].map(f=>Array.from({length:f*f*2},R));
    for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let c=0;c<2;c++){let v=0,a=.52;[4,8,16,32].forEach((f,o)=>{const u=x/N*f,w=y/N*f,i=u|0,j=w|0;let p=u-i,q=w-j;p=p*p*(3-2*p);q=q*q*(3-2*q);const G=(m,n)=>g[o][((n%f)*f+m%f)*2+c];v+=a*((G(i,j)*(1-p)+G(i+1,j)*p)*(1-q)+(G(i,j+1)*(1-p)+G(i+1,j+1)*p)*q);a*=.5;});nd[(y*N+x)*4+c]=v*255;}}
  const nt=new THREE.DataTexture(nd,N,N);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.minFilter=nt.magFilter=THREE.LinearFilter;nt.needsUpdate=true;
  const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
  const U={tD:{value:null},tN:{value:nt},uI:{value:new THREE.Matrix4()},uC:{value:new THREE.Vector3()},uT:{value:0},uK:{value:0},uH:{value:new THREE.Color()},uS:{value:new THREE.Vector3(0,1,0)},uL:{value:new THREE.Color()}};
  const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const m=new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D tD,tN;uniform mat4 uI;uniform vec3 uC,uS;uniform vec3 uH,uL;uniform float uT,uK;varying vec2 v;
${road}
float den(vec3 p){float h=p.y-roadY(p.z);if(h>46.)return 0.;
 vec2 w=vec2(uT*.55,uT*.22);vec2 a=texture2D(tN,(p.xz+w)*.0043+vec2(0.,p.y*.0021)).rg,b=texture2D(tN,(p.xz-w*1.7)*.0155+vec2(p.y*.011,0.)).rg;
 float n=a.r*.68+b.g*.32,bank=smoothstep(.40,.62,texture2D(tN,vec2(.37,p.z*.0021)).r);
 // низ плотный, верх рваный
 float top=5.+22.*a.g*(.45+.75*bank);return smoothstep(.36,.66,n+.12*bank)*(1.-smoothstep(top*.35,top,h))*(.35+.85*bank);}
void main(){float z=texture2D(tD,v).r;vec4 q=uI*vec4(vec3(v,z)*2.-1.,1.);vec3 P=q.xyz/q.w,d=P-uC;float L=min(length(d),340.);d=normalize(d);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.,x0=7.;vec3 S=vec3(0.);if(L<x0){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float g=pow(max(dot(d,uS),0.),7.);float lum=dot(uH,vec3(.3,.6,.1));vec3 c=mix(uH,vec3(lum)*vec3(1.02,1.02,1.06),.45)*1.12+uL*(.035+.42*g);
 // шаги чаще рядом, реже вдали
 float pr=x0;for(int i=0;i<14;i++){float t=(float(i)+1.)/14.,x=x0+(L-x0)*t*t,s=x-pr,at=pr+s*j;vec3 p=uC+d*at;float k=den(p)*uK*smoothstep(9.,42.,at)*.034;float e=exp(-k*s);S+=T*(1.-e)*c;T*=e;pr=x;if(T<.02)break;}
 gl_FragColor=vec4(S,T);}`});
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));
  const F=composer.passes[2].uniforms,B=composer.passes[1],old=B.render;let ms=0;
  B.render=function(r,wb,rb,...a){try{draw(rb);}catch(e){F.uFog.value=0;console.warn('туман',e);}return old.call(this,r,wb,rb,...a);};
  function draw(rb){const S=state();if(S.k<.01||!rb.depthTexture){F.uFog.value=0;return;}
    const w=Math.max(2,rb.width>>1),h=Math.max(2,rb.height>>1);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    U.tD.value=rb.depthTexture;U.uI.value.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse).invert();camera.getWorldPosition(U.uC.value);U.uT.value=time();U.uK.value=S.k;U.uH.value.copy(S.haze);U.uS.value.copy(S.dir).normalize();U.uL.value.copy(S.sun);
    const t=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.setRenderTarget(rt);renderer.autoClear=false;renderer.render(sc,cam);renderer.autoClear=ac;renderer.setRenderTarget(t);
    F.tFog.value=rt.texture;F.tDep.value=rb.depthTexture;F.uFog.value=1;F.uFpx.value.set(1/w,1/h);F.uNF.value.set(camera.near,camera.far);}
  return {rt,U};}
