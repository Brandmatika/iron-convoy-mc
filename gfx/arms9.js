/* ===== Ступень 9 · бита и обрез =====
   Модели собраны кодом, каждая одной сеткой с цветом в вершинах. Ствол смотрит по +z, рукоять в начале координат, как у пистолета. */
export function buildArms9({THREE}){
  const parts=()=>({p:[],n:[],c:[]}),put=(A,g,hex)=>{g=g.toNonIndexed();const c=new THREE.Color(hex);A.p.push(...g.attributes.position.array);A.n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)A.c.push(c.r,c.g,c.b);};
  const mk=(A,r,m,name)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:r,metalness:m}));o.castShadow=true;o.name=name;const G=new THREE.Group();G.add(o);return G;};
  const cyl=(r0,r1,l,z,x,y)=>new THREE.CylinderGeometry(r1,r0,l,12,1).rotateX(Math.PI/2).translate(x,y,z+l/2),S=parts();
  for(const s of [-1,1]){put(S,cyl(.0135,.0125,.34,.02,s*.0135,.012),0x23262a);put(S,new THREE.CylinderGeometry(.0092,.0092,.002,10).rotateX(Math.PI/2).translate(s*.0135,.012,.3605),0x020202);}
  put(S,new THREE.BoxGeometry(.046,.05,.085).translate(0,.004,-.012),0x565b60);put(S,new THREE.BoxGeometry(.044,.032,.15).translate(0,-.016,.125),0x5a331a);
  put(S,new THREE.BoxGeometry(.034,.05,.075).rotateX(-.55).translate(0,-.035,-.062),0x5a331a);put(S,new THREE.BoxGeometry(.032,.075,.045).rotateX(-.25).translate(0,-.078,-.082),0x4b2a15);
  put(S,new THREE.TorusGeometry(.021,.003,6,14).rotateY(Math.PI/2).translate(0,-.036,-.012),0x23262a);
  const pts=[[.0001,-.11],[.021,-.108],[.021,-.095],[.0125,-.085],[.012,.10],[.016,.28],[.026,.48],[.032,.62],[.031,.70],[.022,.735],[.0001,.742]].map(([x,y])=>new THREE.Vector2(x,y)),B=parts();
  const g=new THREE.LatheGeometry(pts,14),q=g.toNonIndexed(),P=q.attributes.position;B.p.push(...P.array);B.n.push(...q.attributes.normal.array);const wood=new THREE.Color(0x9a6a38),tape=new THREE.Color(0x15161a);
  for(let i=0;i<P.count;i++){const y=P.getY(i),k=y<.12?tape:wood,v=.88+.12*Math.sin(P.getX(i)*300+y*14);B.c.push(k.r*v,k.g*v,k.b*v);}
  return {sawed:mk(S,.42,.35,'Arms9:sawed'),bat:mk(B,.5,0,'Arms9:bat'),muzzle:{pistol:.22,sawed:.36}};}
/* дробь: 9 дробин веером. Сильно до 4 м, к 12 м слабеет, дальше почти ничего */
export function pellets(dist,off){const cone=.19;if(dist>24||Math.abs(off)>cone)return 0;const near=dist<4?1:dist<12?1-(dist-4)/8*.62:Math.max(0,.38-(dist-12)/12*.34),side=1-(Math.abs(off)/cone)**2*.55;return Math.round(48*near*side*(dist<3?1.25:1));}
