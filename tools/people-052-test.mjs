/* Прохожие без картинки: слышат выстрел, пугаются, бегут прочь, страх переходит к соседям, потом снова гуляют и болтают. */
import assert from 'node:assert/strict';import {hearPanic,pedMind,look8,BEARDS} from '../gfx/people8.js';
let s=5;const rnd=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/2**32),R={a:0,b:40,h:0},R2={a:0,b:40,h:9};
const P=[{x:20,v:1,r:R},{x:21.2,v:-1,r:R},{x:26,v:1,r:R2},{x:36,v:1,r:R2}];let t=0;const run=n=>{for(let i=0;i<n*30;i++){t+=1/30;for(const d of P){const a=pedMind(d,P,t,1/30,rnd);if(!['talk','phone','look'].includes(a)){d.x+=d.v*(a==='run'?2.9:1)/30;if(d.x<0||d.x>40){d.x=Math.max(0,Math.min(40,d.x));d.v*=-1;}}}}};
const seen=new Set();for(let i=0;i<400;i++){run(.5);for(const d of P)seen.add(d.act8);}assert(seen.has('talk')&&seen.has('phone')&&seen.has('walk'),[...seen].join());
P.forEach((d,i)=>Object.assign(d,{x:10+i*3,fear:0,flee:false,act8:'walk',talkTo:null}));hearPanic(P,12,0,6,t);assert(!(P[3].fear>0),'дальний сам не слышит');run(1.6);assert.equal(P[0].act8,'run');assert(P[0].x<10.5||P[0].v<0,'бежит от выстрела');assert(P[3].flee,'страх дошёл до соседа');run(25);assert(P.every(d=>!d.flee),'успокоились');
const f=new Set();for(let i=0;i<60;i++)f.add(look8(i,{beard:i%2,arms:'skin',bandana:i%3===0}).beard);assert(BEARDS.every(b=>f.has(b)));console.log('ok: прохожие и внешность 0.52');
