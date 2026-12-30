/* ===== Ступень 7 · следы шин и вода из-под колёс =====
   Чёрный след: кольцо из 700 отрезков, одна сетка, один вызов. Отрезок бледнеет за 45 секунд.
   Сама езда (сцепление, крен, занос) считается в index.html: GRIP, stepPlayerDrive, steerTo, drive. */
export function buildRide7({THREE,scene,ground,time}){
  const N=700,pos=new Float32Array(N*12),born=new Float32Array(N*8),idx=[];let n=0;
  for(let i=0;i<N;i++){const v=i*4;idx.push(v,v+1,v+2,v+1,v+3,v+2);for(let k=0;k<4;k++){born[(v+k)*2]=-1e3;born[(v+k)*2+1]=0;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aB',new THREE.BufferAttribute(born,2));g.setIndex(idx);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uT:{value:0}},
    vertexShader:'attribute vec2 aB;uniform float uT;varying float vA;void main(){vA=aB.y*(1.-clamp((uT-aB.x)/45.,0.,1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float vA;void main(){if(vA<.01)discard;gl_FragColor=vec4(.006,.006,.007,vA);}'});
  const o=new THREE.Mesh(g,m);o.name='Ride7:skids';o.frustumCulled=false;o.renderOrder=2;o.visible=false;scene.add(o);
  const last=new WeakMap();
  return {mesh:o,get count(){return n;},
    /* key — чьё колесо, k — сила следа 0..1; k=0 обрывает линию */
    mark(key,x,z,k,w=.085){const L=last.get(key);if(k<.05){last.delete(key);return;}
      if(!L){last.set(key,{x,z,k});return;}const dx=x-L.x,dz=z-L.z,d=Math.hypot(dx,dz);if(d<.22)return;if(d>3){last.set(key,{x,z,k});return;}
      const nx=-dz/d*w,nz=dx/d*w,i=n%N,y0=ground(L.x,L.z)+.03,y1=ground(x,z)+.03,a=L.nx??nx,b=L.nz??nz;
      pos.set([L.x+a,y0,L.z+b,L.x-a,y0,L.z-b,x+nx,y1,z+nz,x-nx,y1,z-nz],i*12);const t=time();
      born.set([t,L.k*.92,t,L.k*.92,t,k*.92,t,k*.92],i*8);n++;last.set(key,{x,z,k,nx,nz});o.visible=true;
      for(const q of ['position','aB']){const A=g.attributes[q];A.needsUpdate=true;}},
    tick(){m.uniforms.uT.value=time();}};}
