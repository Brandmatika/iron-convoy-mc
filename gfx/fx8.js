/* ===== Искры и поворотники (0.50) =====
   Искры: 400 штук в одной сетке, один вызов отрисовки, новые объекты не создаются.
   Поворотники: жёлтые лампы в одной общей сетке на все машины, без ореола. */
export function buildFx8({THREE,scene,time}){
  const N=400,p0=new Float32Array(N*12),v0=new Float32Array(N*12),b0=new Float32Array(N*8),cr=new Float32Array(N*8),ix=new Uint16Array(N*6);let n=0,until=-1;
  for(let i=0;i<N;i++){for(let k=0;k<4;k++){cr[(i*4+k)*2]=k&1?1:-1;cr[(i*4+k)*2+1]=k>1?1:0;b0[(i*4+k)*2]=-99;b0[(i*4+k)*2+1]=1;}const v=i*4;ix.set([v,v+1,v+2,v+1,v+3,v+2],i*6);}
  const g=new THREE.BufferGeometry(),A=(k,a,s)=>{const q=new THREE.BufferAttribute(a,s);g.setAttribute(k,q);return q;};
  const P=A('position',p0,3),V=A('aV',v0,3),B=A('aB',b0,2);A('aC',cr,2);g.setIndex(new THREE.BufferAttribute(ix,1));for(const q of [P,V,B])q.setUsage(THREE.DynamicDrawUsage);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0}},
    vertexShader:`attribute vec3 aV;attribute vec2 aB,aC;uniform float uT;varying float vK;varying float vS;
void main(){float t=uT-aB.x,k=t/aB.y;vK=k;vS=aC.y;if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 q=position+aV*t+vec3(0.,-4.9*t*t,0.),d=aV+vec3(0.,-9.8*t,0.);
 float y=max(q.y,.03);q.y=y;vec4 a=modelViewMatrix*vec4(q,1.),b=modelViewMatrix*vec4(q-d*min(.03,t),1.);
 vec3 e=a.xyz-b.xyz;vec2 w=length(e.xy)>1e-4?normalize(vec2(-e.y,e.x)):vec2(1.,0.);vec4 r=mix(b,a,aC.y);
 r.xy+=w*aC.x*max(.009,-r.z*.0016);gl_Position=projectionMatrix*r;}`,
    fragmentShader:`varying float vK;varying float vS;void main(){if(vK>=1.)discard;float f=(1.-vK*vK)*(.25+.75*vS);gl_FragColor=vec4(mix(vec3(1.,.72,.34),vec3(.9,.22,.04),vK)*f*1.5,f);}`});
  const o=new THREE.Mesh(g,m);o.name='Fx8:sparks';o.frustumCulled=false;o.renderOrder=5;o.visible=false;scene.add(o);
  /* поворотники */
  const M=96,lamp=new THREE.InstancedMesh(new THREE.BoxGeometry(.03,.05,.10),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.56,.06)}),M);
  lamp.name='Fx8:blink';lamp.frustumCulled=false;lamp.count=0;lamp.visible=false;scene.add(lamp);
  const mx=new THREE.Matrix4(),lm=new THREE.Matrix4();
  return {sparks:o,lamp,get count(){return n;},
    /* x,y,z — место касания, dx,dz — скорость скольжения, k — сила 0..1 */
    scrape(x,y,z,vx,vz,nx,nz,k){const t=time(),c=Math.max(1,Math.round(2+k*7)),life=.55;
      for(let q=0;q<c;q++){const i=n++%N,r=Math.random,sp=.35+r()*.6,X=vx*sp+nx*(.4+r()*1.6)+(r()-.5)*1.6,Y=.3+r()*(1.2+k*1.6),Z=vz*sp+nz*(.4+r()*1.6)+(r()-.5)*1.6,L=.18+r()*life;
        for(let a=0;a<4;a++){const j=(i*4+a)*3,u=(i*4+a)*2;p0[j]=x+(r()-.5)*.04;p0[j+1]=y;p0[j+2]=z;v0[j]=X;v0[j+1]=Y;v0[j+2]=Z;b0[u]=t-(q/c)*.016;b0[u+1]=L;p0[j]=p0[(i*4)*3];}}
      until=t+.9;o.visible=true;P.needsUpdate=V.needsUpdate=B.needsUpdate=true;},
    tick(cars,cam){const t=time();m.uniforms.uT.value=t;if(t>until)o.visible=false;
      let k=0;for(const c of cars){if(!c.blink||!c.c||c.dead)continue;const L=c.c.blinkAt;if(!L){c.blinkT=0;continue;}
        if(!c.blinkT||c.blinkS!==c.blink){c.blinkT=t;c.blinkS=c.blink;}if((t-c.blinkT)%.72>.4)continue;
        const r=c.c.root;if(Math.hypot(r.position.x-cam.x,r.position.z-cam.z)>130)continue;r.updateMatrixWorld();
        for(const [x,y,z] of L){if(k>=M)break;lm.makeTranslation(-c.blink*x,y,z);lamp.setMatrixAt(k++,mx.multiplyMatrices(r.matrixWorld,lm));}}
      for(const c of cars)if(!c.blink)c.blinkT=0;
      lamp.count=k;lamp.visible=k>0;if(k)lamp.instanceMatrix.needsUpdate=true;}};}
