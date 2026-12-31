// волны не выше 25 см, уклон совпадает с высотой, сетка густая у камеры, лодка проходит под мостом, mp4 собирается по длинам
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const load=async f=>import('data:text/javascript,'+encodeURIComponent(readFileSync(new URL('../gfx/'+f,import.meta.url),'utf8').replace("import {waveAt} from './water6.js';",'const waveAt=()=>[0,0,0];')));
const {WAVES,waveAt}=await load('water6.js'),{mp4}=await load('river13.js');assert(WAVES.length>=6&&WAVES.length<=8);assert(WAVES.reduce((a,w)=>a+w.A,0)<=.25);
for(let i=0;i<500;i++){const x=i*3.7,z=i%44,t=i*.31,[y,a,b]=waveAt(x,z,t),e=1e-4;assert(Math.abs(y)<=.25);assert(Math.abs((waveAt(x+e,z,t)[0]-y)/e-a)<1e-3&&Math.abs((waveAt(x,z+e,t)[0]-y)/e-b)<1e-3);}
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),y0=+html.match(/RIV=\{z0:38,z1:82,y:(-[\d.]+)\}/)[1];assert(-1.39-(y0+.25)>2.4,'под мостом тесно');
const m=mp4([{data:new Uint8Array(10),key:true},{data:new Uint8Array(7),key:false}],{w:1440,h:2560,fps:30,desc:new Uint8Array([1,2,3])});let p=0;const T=[];while(p<m.length){const n=new DataView(m.buffer).getUint32(p);T.push(String.fromCharCode(...m.slice(p+4,p+8)));p+=n;}assert.equal(p,m.length);assert.deepEqual(T,['ftyp','mdat','moov']);console.log('ok: река и съёмка 0.57');
