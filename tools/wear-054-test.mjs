// крой: жилет поверх футболки, рука и шея открыты, внешность повторяется по номеру
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const load=async f=>import('data:text/javascript,'+encodeURIComponent(readFileSync(new URL('../gfx/'+f,import.meta.url),'utf8')));
const {vestCut,teeCut,jeanCut}=await load('wear8.js'),{face8,FACES,facePoint}=await load('face8.js'),o={open:true,arms:'short'};
assert(vestCut(.12,1.25,.1,o)>0&&vestCut(.12,1.25,-.12,o)>0);assert(vestCut(0,1.25,.11,o)<0,'спереди раскрыт');assert(vestCut(0,1.25,-.11,o)>0,'спина целая');
assert(vestCut(.33,1.44,-.09,o)<0,'рука свободна');assert(vestCut(0,1.6,-.05,o)<0,'шея свободна');assert(teeCut(.28,1.44,-.09,o)>0&&teeCut(.40,1.44,-.09,o)<0);assert(teeCut(.6,1.44,-.09,{arms:'long'})>0);assert(jeanCut(.12,.5,0,{})>0&&jeanCut(.12,1.1,0,{})<0);
for(let i=0;i<200;i++){const a=face8(i,{beard:i%2}),b=face8(i,{beard:i%2});assert.deepEqual(a,b);assert(FACES[a.face]);}
for(const F of FACES)for(let i=0;i<300;i++){const p=[Math.sin(i)*.09,1.55+i/300*.25,Math.cos(i*3)*.11],q=facePoint(...p,F,true);assert(Math.hypot(...q.map((v,k)=>v-p[k]))<.03);}
console.log('ok: одежда и лица 0.54');
