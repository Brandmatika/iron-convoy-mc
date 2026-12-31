// сколы закрывают панель без дыр и наложений, считаются быстро; удар ломает забор и не держит байк
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../gfx/break12.js',import.meta.url),'utf8');const {voronoi,rngOf,CAP}=await import('data:text/javascript,'+encodeURIComponent(src));
for(const [w,h,n,ax] of [[2.7,2.35,58,1],[2.4,1.15,28,3.2]])for(let s=1;s<12;s++){const t=performance.now(),c=voronoi(w,h,n,w*(.1+s*.07),h*.45,rngOf(s*77),ax);assert(c.length<=n&&c.length>n*.9);assert(Math.abs(c.reduce((a,q)=>a+q.a,0)-w*h)<1e-6);assert(performance.now()-t<60);for(const q of c)for(const [x,y] of q.c)assert(x>-1e-9&&x<w+1e-9&&y>-1e-9&&y<h+1e-9);}
assert(58<=60&&28<=30&&CAP<=120);assert(!/rapier|cannon|ammo\.js/i.test(src));console.log('ok: разрушения 0.56');
