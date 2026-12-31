// обрез: сильно вблизи, слабо за 12 м, веер узкий
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../gfx/arms9.js',import.meta.url),'utf8');const {pellets}=await import('data:text/javascript,'+encodeURIComponent(src));
assert(pellets(2,0)>=48);assert(pellets(12,0)<=20&&pellets(12,0)>5);assert(pellets(20,0)<12);assert.equal(pellets(3,.3),0);assert.equal(pellets(30,0),0);
for(let d=1;d<24;d++)assert(pellets(d+1,0)<=pellets(d,0));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');for(const id of ['task','mapBox','drive','beltBox','pad','intro','pause','church','credits'])assert(html.includes('id="'+id+'"'),id);
assert(!/[\u{1F300}-\u{1FAFF}]/u.test(readFileSync(new URL('../gfx/ui9.js',import.meta.url),'utf8')));console.log('ok: arms and ui 0.53');
