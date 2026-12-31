/* ===== Ступень 9 · интерфейс (0.53) =====
   Меню, экран езды, ремень с оружием, пауза, собрание, телефон. DOM меняется только при новом значении.
   Игра отдаёт сюда состояние раз в 0,1 с (tick), а интерфейс зовёт игру через api. */
const $=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v;
const W='#F1F0EA',A='#111417',O='#FF6B1A';
export const GUNS=[{id:'fists',name:'Кулаки',note:'Тихо и без шума для полиции',path:'M22 34h58v46H22zM88 30q0-14 16-14h84q14 0 14 12 0 5-3 8 9 3 9 12 0 6-4 9 6 3 6 11 0 7-5 10 2 3 2 7 0 13-15 13h-88q-16 0-16-16zM152 34h46v5h-46zM152 54h52v5h-52zM152 74h50v5h-50zM100 58h34q8 0 8 7v15h-5V68q0-5-5-5h-32z'},
 {id:'bat',name:'Бита',note:'Достаёт почти на два метра',path:'M10 74q-4-12 7-15l10-2 112-25q50-12 88-14 24 0 24 18t-22 22q-40 6-88 8L31 74l-9 5q-9 3-12-5z'},
 {id:'pistol',name:'Пистолет',note:'Стреляет пешком и с байка',path:'M46 22h166q8 0 8 8v20q0 6-6 6h-64q-2 24-26 24h-14l-8 26q-2 4-6 4H60q-7 0-5-7l14-46q-23-1-23-14zM112 57l-5 15h15q12 0 13-15zM176 30v14h5V30zM186 30v14h5V30z'},
 {id:'sawed',name:'Обрез',note:'Бьёт только вблизи, дальше 12 метров слабо',path:'M112 28h140v11H112zM112 42h140v11H112zM150 56h54v12h-54zM66 28h42v30h-14q-3 18-22 18h-8q-14 4-22 22-4 8-13 5l-15-6q-7-3-3-10 14-26 30-40 8-7 25-19zM76 58q-2 8-7 10h4q8 0 11-10z'}];
const KEYS=[['W A S D','ехать и рулить, пешком идти'],['Пробел','ручник, пешком прыжок'],['Shift','бег'],['ЛКМ или R','огонь или удар'],['ПКМ','прицел, зажать: обзор'],['Tab, 1-4','оружие'],['T','перезарядка'],['X','удар рукой'],['Z','присед'],['E','слезть, сесть, забрать'],['F','строй колонны'],['V','вид назад'],['C','камера'],['Q','камера прямо'],['P или Esc','пауза'],['M','звук'],['O','дождь'],['N','время суток'],['G','счётчик FPS'],['Shift + 0-6','ступень графики']];
const HINTS={go:[['W','газ'],['A D','поворот']],form:[['F','сменить строй']],fire:[['ЛКМ','огонь'],['ПКМ','прицел']],off:[['E','слезть с байка']],foot:[['W A S D','идти'],['Shift','бег']],mount:[['E','сесть на байк']],take:[['E','забрать']],gun:[['Tab','сменить оружие']],back:[['S','тормоз и назад']],crouch:[['Z','присед']]};
export function makeUi9(api){
  const memo=new Map(),set=(el,k,v)=>{let m=memo.get(el);if(!m)memo.set(el,m={});if(m[k]===v)return;m[k]=v;if(k==='text')el.textContent=v;else if(k==='html')el.innerHTML=v;else if(k==='hidden')el.hidden=v;else if(k[0]==='.')el.classList.toggle(k.slice(1),v);else el.style.setProperty(k,v);};
  const body=document.body,load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch(e){return d;}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
  const S=Object.assign({vol:80,q:'auto',slow:true,ui:100},load('ironconvoy.settings',{})),seen=new Set(load('ironconvoy.hints',[]));
  const U={settings:S,belt:false,talk:false};
  const fit=()=>{const r=document.documentElement;set(r,'--fit',String(cl(Math.min(innerWidth/1600,innerHeight/900),.56,1.5)));set(r,'--ui',String(S.ui/100));};fit();addEventListener('resize',fit);
  const apply=()=>{fit();api.volume(S.vol/100);api.quality(S.q);save('ironconvoy.settings',S);};
  /* --- листы: меню и пауза --- */
  let sheet=null,sel=0;const navs=()=>sheet?[...sheet.querySelectorAll('nav button')].filter(b=>!b.hidden&&b.offsetParent):[];
  const mark=i=>{const N=navs();if(!N.length)return;sel=(i+N.length)%N.length;N.forEach((b,k)=>b.classList.toggle('on',k===sel));};
  const page=(html)=>{const p=sheet.querySelector('.page');p.innerHTML=html||'';sheet.classList.toggle('sub',!!html);body.classList.toggle('sheetsub',!!html);p.scrollTop=0;return p;};
  const backBtn='<p><button class="xc" data-back style="font-size:1.9em;min-height:44px;color:var(--o)">Назад</button></p>';
  const settings=()=>{const p=page(`<h3>Настройки</h3><div class="set"><span>Звук</span><input type="range" min="0" max="100" value="${S.vol}" aria-label="Громкость">
<span>Качество</span><div data-k="q">${[['low','Низкое'],['high','Высокое'],['auto','Авто']].map(([v,n])=>`<button data-v="${v}" class="${S.q===v?'on':''}">${n}</button>`).join('')}</div>
<span>Замедление на ударах</span><div data-k="slow">${[[true,'Да'],[false,'Нет']].map(([v,n])=>`<button data-v="${v}" class="${S.slow===v?'on':''}">${n}</button>`).join('')}</div>
<span>Размер текста</span><div data-k="ui">${[[85,'Меньше'],[100,'Обычный'],[120,'Крупнее']].map(([v,n])=>`<button data-v="${v}" class="${S.ui===v?'on':''}">${n}</button>`).join('')}</div></div>${sheet.id==='intro'?`<h3>Авторы и лицензии</h3>${$('credits').innerHTML}`:''}${backBtn}`);
    p.querySelector('input').oninput=e=>{S.vol=+e.target.value;apply();};
    p.onclick=e=>{const b=e.target.closest('[data-v]');if(e.target.closest('[data-back]'))return page('');if(!b)return;const k=b.parentNode.dataset.k,v=b.dataset.v;S[k]=k==='slow'?v==='true':k==='ui'?+v:v;for(const q of b.parentNode.children)q.classList.toggle('on',q===b);apply();};};
  const keys=()=>{page(`<h3>Клавиши</h3><div class="keys">${KEYS.map(([k,t])=>`<b>${k}</b><span>${t}</span>`).join('')}</div>${backBtn}`).onclick=e=>{if(e.target.closest('[data-back]'))page('');};};
  const jobs=()=>{const J=api.jobs();page(`<h3>Дела</h3>${J.map(j=>`<div class="job ${j.state||''}"><b>${j.title}</b><span>${j.desc||''}</span></div>`).join('')||'<p>Пока пусто</p>'}${backBtn}`).onclick=e=>{if(e.target.closest('[data-back]'))page('');};};
  const city=()=>{const p=page(`<h3>Карта города</h3><canvas id="cityMap" width="900" height="900"></canvas><p style="margin-top:.8em">Оранжевый район ваш, штриховка у соперников. Белый ромб: цель.</p>${backBtn}`);api.cityMap(p.querySelector('canvas'));p.onclick=e=>{if(e.target.closest('[data-back]'))page('');};};
  U.open=el=>{sheet=el;page('');el.classList.add('on');mark(0);};U.close=el=>{el.classList.remove('on','sub');body.classList.remove('sheetsub');if(sheet===el)sheet=null;};
  for(const el of [$('intro'),$('pause')])el.querySelector('nav').addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&sheet===el)mark(navs().indexOf(b));});
  addEventListener('keydown',e=>{if(!sheet||sheet.id==='church')return;const sub=sheet.classList.contains('sub');
    if(e.code==='ArrowDown'||e.code==='KeyS'){mark(sel+1);e.preventDefault();}else if(e.code==='ArrowUp'||e.code==='KeyW'){mark(sel-1);e.preventDefault();}
    else if(e.code==='Enter'||e.code==='Space'){if(e.target.closest?.('.page'))return;const b=navs()[sel];if(b){e.preventDefault();e.stopImmediatePropagation();b.click();}}
    else if(e.code==='Escape'&&sub){page('');e.preventDefault();e.stopImmediatePropagation();}},true);
  $('bSet').onclick=settings;$('pSet').onclick=settings;$('pKeys').onclick=keys;$('pJobs').onclick=jobs;$('pMap').onclick=city;$('pQuit').onclick=()=>api.quit();
  $('bRoads').onclick=()=>{const on=$('bRace').hidden;$('bRace').hidden=$('bMountain').hidden=!on;mark(navs().indexOf(on?$('bRace'):$('bRoads')));};
  /* --- всплывающее справа сверху: появилось по делу, погасло через 3 секунды --- */
  const popT={},prev={};const pop=(id,t,hold=3)=>{popT[id]=t+hold;};
  const form=(list,wide)=>{const n=list.length,k=wide?`viewBox="0 0 158 44"`:`viewBox="0 0 74 206"`;let s='';const L=Math.min(28,190/Math.max(6,n)*1.05),st=Math.min(28,(200-L)/Math.max(1,n-1));
    list.forEach((u,i)=>{const y=2+i*st,x=u.side>.4?42:u.side<-.4?14:u.mid?28:i%2?14:42,late=u.late>4;
      const R=(X,Y,w,h,a)=>wide?`<rect x="${(150-Y*158/206-h*.78).toFixed(1)}" y="${(X*.6).toFixed(1)}" width="${(h*.78).toFixed(1)}" height="${(w*.64).toFixed(1)}" rx="4.6" ${a}/>`:`<rect x="${X}" y="${Y.toFixed(1)}" width="${w}" height="${h.toFixed(1)}" rx="7" ${a}/>`;
      if(late)s+=R(x,y,15,L,`fill="none" stroke="${W}" stroke-width="${wide?2:3}" stroke-dasharray="5 4"`);else s+=R(x,y,u.me?17:14,u.me?L*1.12:L,`fill="${u.me?O:W}" stroke="${A}" stroke-width="2"`);});return `<svg aria-hidden="true" ${k}>${s}</svg>`;};
  /* q: снимок состояния игры */
  U.tick=q=>{const t=q.t;if(!q.started)return;
    set(body,'.play',true);
    set($('task'),'hidden',!q.title);if(q.title){set($('mTitle'),'text',q.title);set($('mDesc'),'text',q.desc||'');}
    set($('spd'),'text',q.speed);set($('spdBox'),'hidden',q.foot);
    const fk=q.form.map(u=>[u.me?1:0,u.late>4?1:0,Math.sign(Math.round(u.side)),u.mid?1:0].join('')).join(),mob=body.classList.contains('mob');set($('form'),'hidden',q.form.length<2||q.foot);
    if(prev.fk!==fk+mob){prev.fk=fk+mob;set($('fmSvg'),'html',form(q.form,mob));}
    set($('fmA'),'text',q.formA||'');set($('fmB'),'text',q.formB||'');
    const nv=q.nav;set($('nav'),'hidden',!nv);if(nv){set($('navTxt'),'text',nv.text);if(prev.nv!==nv.kind){prev.nv=nv.kind;$('navArrow').innerHTML=nv.kind==='up'?`<path d="M29 56V20" fill="none" stroke="${W}" stroke-width="10"/><path d="M11 24L29 2l18 22z" fill="${W}"/>`:nv.kind==='turn'?`<path d="M14 54V26q0-12 14-12 12 0 12 12v10" fill="none" stroke="${W}" stroke-width="10"/><path d="M24 34h32L40 54z" fill="${W}"/>`:`<g ${nv.kind==='left'?'transform="matrix(-1 0 0 1 58 0)"':''}><path d="M14 54V28q0-10 10-10h16" fill="none" stroke="${W}" stroke-width="10"/><path d="M36 2l20 16-20 16z" fill="${W}"/></g>`;}}
    if(prev.hp!==undefined){if(q.hp<prev.hp-.4)pop('hp',t);if(q.resp!==prev.resp&&Math.abs(q.resp-prev.r0)>=5){pop('resp',t);prev.r0=q.resp;}if(q.cash!==prev.cash)pop('cash',t);if(q.pol!==prev.pol&&(q.pol||prev.pol))pop('pol',t,4);if(q.dist&&q.dist!==prev.dist)pop('dist',t);if(q.fired)pop('ammo',t);if(q.car!==undefined&&prev.car!==undefined&&q.car<prev.car)pop('car',t);}else prev.r0=q.resp;
    if(q.foot&&q.gun>1)popT.ammo=Math.max(popT.ammo||0,t+.3);if(q.hp<35)popT.hp=t+.3;if(q.pol)popT.pol=Math.max(popT.pol||0,t+.3);
    Object.assign(prev,{hp:q.hp,resp:q.resp,cash:q.cash,pol:q.pol,dist:q.dist,car:q.car});
    if(q.foot&&q.gun<2)popT.ammo=0;for(const id of ['hp','ammo','resp','cash','dist','pol','car'])set($('p_'+id),'.on',(popT[id]||0)>t);
    set($('hpVal'),'text',Math.round(q.hp));set($('hp'),'width',cl(q.hp,0,100)+'%');set($('p_hp'),'.low35',q.hp<35);
    set($('ammo'),'text',q.mag);set($('ammo2'),'text',q.pool);set($('resp'),'text',q.resp);set($('cash'),'text',q.cash);set($('distN'),'text',q.dist||'');set($('distS'),'text',q.distS||'');
    set($('polN'),'text',['','Полиция рядом','Погоня полиции','Вся полиция района'][q.pol||0]);if(q.car!==undefined)set($('carN'),'text',Math.round(q.car));
    // подсказки: один раз, когда действие впервые понадобилось
    if(!mob){const w=q.need;if(w&&HINTS[w]&&!seen.has(w)&&t>(U.keyT||0)+.4){seen.add(w);save('ironconvoy.hints',[...seen]);$('key').innerHTML=HINTS[w].map(([k,n])=>`<b>${k}</b><span>${n}</span>`).join('&ensp;');$('key').classList.add('on');U.keyT=t+4.2;}
      if(U.keyT&&t>U.keyT)$('key').classList.remove('on');}
    if(mob){set($('pAct'),'hidden',!q.act);if(q.act)set($('pAct'),'text',q.act);const f=q.foot?'jump':'hand';if(prev.f!==f){prev.f=f;$('pHand').innerHTML=ICON[f];$('pHand').setAttribute('aria-label',q.foot?'Прыжок':'Ручник');$('pForm').innerHTML=ICON[q.foot?'reload':'form'];$('pForm').setAttribute('aria-label',q.foot?'Перезарядка':'Сменить строй');}
      if(prev.g!==q.gun){prev.g=q.gun;$('pGun').innerHTML=`<svg aria-hidden="true" width="46" height="24" viewBox="0 0 260 110"><path d="${GUNS[q.gun].path}" fill="${W}" fill-rule="evenodd"/></svg>`;}}};
  let lastLean=0;U.lean=a=>{const d=cl(a*57.3*.4,-6,6);if(Math.abs(d-lastLean)>.25){lastLean=d;$('spdBox').style.transform=`rotate(${d.toFixed(1)}deg)`;}};
  U.canvasMap=(m,o)=>{};
  /* --- реплики и выбор --- */
  let sayQ=[],sayT=0,sayDone=null;U.say=(who,text,sec)=>{sayQ.push({who,text,sec:sec||cl(1.4+text.length*.055,2,7)});};
  U.ask=(who,text,opts)=>new Promise(ok=>{sayQ.length=0;sayT=1e9;$('say').innerHTML=`<b>${who}</b><span>${text}</span><div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${o}</button>`).join('')}</div>`;$('say').classList.add('on');U.talk=true;body.classList.add('talk');
    const fin=i=>{$('say').onclick=null;removeEventListener('keydown',kd,true);$('say').classList.remove('on');sayT=0;U.talk=false;body.classList.remove('talk');ok(i);},kd=e=>{const n=+e.key-1;if(n>=0&&n<opts.length){e.preventDefault();e.stopImmediatePropagation();fin(n);}};
    $('say').onclick=e=>{const b=e.target.closest('[data-i]');if(b)fin(+b.dataset.i);};addEventListener('keydown',kd,true);});
  U.sayTick=dt=>{if(U.talk)return;if(sayT>0){sayT-=dt;if(sayT<=0)$('say').classList.remove('on');}else if(sayQ.length){const q=sayQ.shift();$('say').innerHTML=`${q.who?`<b>${q.who}</b>`:''}<span>${q.text}</span>`;$('say').classList.add('on');sayT=q.sec;}};
  U.title=(a,b,sec=4)=>{let t=$('title9');if(!t){t=document.createElement('div');t.id='title9';document.body.append(t);}t.innerHTML=`<b>${a}</b><span>${b||''}</span>`;t.classList.add('on');clearTimeout(U.tt);U.tt=setTimeout(()=>t.classList.remove('on'),sec*1000);};
  U.hush=()=>{sayQ.length=0;if(!U.talk){sayT=0;$('say').classList.remove('on');}};
  /* --- ремень --- */
  const bb=$('beltBox');bb.querySelector('.row').innerHTML=GUNS.map((g,i)=>`<button data-i="${i}" aria-label="${g.name}"><div class="nm"><span>${g.name}</span><span>${i+1}</span></div><svg aria-hidden="true" viewBox="0 0 260 110"><path d="${g.path}" fill-rule="evenodd"/></svg><div class="in"></div></button>`).join('');
  const bs=[...bb.querySelectorAll('button')];
  U.showBelt=(on,g)=>{if(on){bs.forEach((b,i)=>{set(b,'.on',i===g.cur);set(b,'.no',!g.can[i]);set(b.querySelector('.in'),'text',g.can[i]?g.info[i]:g.why[i]);});set($('bName'),'text',GUNS[g.cur].name);set($('bNote'),'text',GUNS[g.cur].note);}U.belt=on;set(body,'.belt',on);};
  bb.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b)api.pickGun(+b.dataset.i,true);});
  /* --- собрание: братья голосуют по одному. Готовый компонент для карьеры --- */
  const arc=(txt,got,top)=>{const c=got?W:W,p=top?'M46 162A180 180 0 0 1 374 162L328 184A130 130 0 0 0 92 184Z':'M46 218A180 180 0 0 0 374 218L328 196A130 130 0 0 1 92 196Z';return `<path d="${p}" fill="${got==='new'?O:'none'}" stroke="${got==='new'?O:W}" stroke-width="5" ${got?'':'stroke-dasharray="14 10"'}/><text fill="${got==='new'?'#0A0C0E':W}" style="font:900 ${txt.length>11?34:46}px var(--xc);letter-spacing:5px" text-anchor="middle"><textPath href="#${top?'arT':'arB'}" startOffset="50%">${txt}</textPath></text>`;};
  U.patch=({top,bottom,mid,name})=>`<svg role="img" aria-label="Нашивки" viewBox="0 0 420 380"><defs><path id="arT" d="M78 190A140 140 0 0 1 342 190"/><path id="arB" d="M45 190A171 171 0 0 0 375 190"/></defs>${arc(name||'IRON CONVOY',top,true)}<circle cx="210" cy="190" r="52" fill="none" stroke="${W}" stroke-width="5" ${mid?'':'stroke-dasharray="14 10"'}/>${mid?`<path d="M210 146l11 30 32 1-25 20 9 31-27-18-27 18 9-31-25-20 32-1z" fill="${W}"/>`:''}${bottom?arc(bottom.text,bottom.got,false):''}</svg>`;
  U.church=({title,name,votes,patch,end,button})=>new Promise(ok=>{const c=$('church');sheet=c;c.innerHTML=`<div class="left"><h2>${title}</h2>${U.patch({...patch,name})}</div><div class="page"><div>${votes.map(v=>`<div class="vote ${v.yes?'':'no'}"><div><b>${v.name}</b><span>${v.why}</span></div><b>${v.yes?'За':'Против'}</b></div>`).join('')}</div><div class="end" hidden><p>${end}</p><button>${button}</button></div></div>`;
    c.classList.add('on');body.classList.remove('play');const V=[...c.querySelectorAll('.vote')];let i=0;const next=()=>{if(i<V.length){V[i++].classList.add('in');api.knock&&api.knock();setTimeout(next,650);}else{c.querySelector('.end').hidden=false;c.querySelector('.end button').focus();}};setTimeout(next,500);
    c.querySelector('.end button').onclick=()=>{c.classList.remove('on');sheet=null;body.classList.add('play');ok(votes.every(v=>v.yes));};});
  /* --- телефон --- */
  const ICON={fire:'<svg aria-hidden="true" width="46" height="46" viewBox="0 0 46 46"><path d="M23 3v11M23 32v11M3 23h11M32 23h11" stroke="#0A0C0E" stroke-width="5"/><circle cx="23" cy="23" r="4" fill="#0A0C0E"/></svg>',
    hand:`<svg aria-hidden="true" width="38" height="38" viewBox="0 0 38 38"><path d="M5 33q2-20 26-24M16 34q2-9 17-13" fill="none" stroke="${W}" stroke-width="5"/></svg>`,jump:`<svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34"><path d="M5 20L17 7l12 13" fill="none" stroke="${W}" stroke-width="6"/><path d="M6 30h22" stroke="${W}" stroke-width="5"/></svg>`,
    reload:`<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"><path d="M26 11A12 12 0 1 0 28 18" fill="none" stroke="${W}" stroke-width="5"/><path d="M30 2v13H17z" fill="${W}"/></svg>`,form:`<svg aria-hidden="true" width="26" height="32" viewBox="0 0 26 32"><g fill="${W}"><rect x="16" width="7" height="13" rx="3.5"/><rect x="3" y="9" width="7" height="13" rx="3.5"/><rect x="16" y="18" width="7" height="13" rx="3.5"/></g></svg>`,
    pause:`<svg aria-hidden="true" width="18" height="18"><path d="M2 1h5v16H2zM11 1h5v16h-5z" fill="${W}"/></svg>`};
  U.touch=K=>{body.classList.add('mob');$('pFire').innerHTML=ICON.fire;$('pPause').innerHTML=ICON.pause;
    const joy=$('joy'),knob=joy.firstElementChild,z=$('zone');let id=null,ox=0,oy=0;const rest=()=>{const r=z.getBoundingClientRect(),P=innerHeight>innerWidth;joy.classList.remove('on');joy.style.left=(P?92:124)+'px';joy.style.top=(r.height-(P?128:94))+'px';knob.style.transform='';};rest();addEventListener('resize',rest);
    const put=e=>{const r=z.getBoundingClientRect();let dx=(e.clientX-r.left-ox)/56,dy=(e.clientY-r.top-oy)/56;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}K.left=dx<-.28;K.right=dx>.28;K.gas=dy<-.22;K.brake=dy>.4;K.sprint=l>.96&&dy<-.7;knob.style.transform=`translate(${dx*39}px,${dy*39}px)`;};
    z.addEventListener('pointerdown',e=>{if(id!==null)return;e.preventDefault();id=e.pointerId;try{z.setPointerCapture(id);}catch(_){}const r=z.getBoundingClientRect();ox=e.clientX-r.left;oy=e.clientY-r.top;joy.style.left=ox+'px';joy.style.top=oy+'px';joy.classList.add('on');});
    z.addEventListener('pointermove',e=>{if(e.pointerId===id)put(e);});for(const n of ['pointerup','pointercancel'])z.addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;K.left=K.right=K.gas=K.brake=K.sprint=false;rest();});
    const hold=(el,k)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch(_){}api.press(k,true);});for(const n of ['pointerup','pointercancel'])el.addEventListener(n,()=>api.press(k,false));};
    hold($('pFire'),'fire');hold($('pHand'),'hand');$('pForm').addEventListener('pointerdown',e=>{e.preventDefault();api.press('form',true);});$('pAct').addEventListener('click',()=>api.press('act',true));$('pPause').addEventListener('click',()=>api.press('pause',true));
    let gt=0,long=false;const g=$('pGun');g.addEventListener('pointerdown',e=>{e.preventDefault();long=false;gt=setTimeout(()=>{long=true;api.press('belt',true);},280);});g.addEventListener('pointerup',()=>{clearTimeout(gt);if(!long)api.press('next',true);});
    // свободное место экрана крутит камеру
    const c=$('game');let lid=null,lx=0,ly=0;c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||lid!==null)return;lid=e.pointerId;lx=e.clientX;ly=e.clientY;try{c.setPointerCapture(lid);}catch(_){}});c.addEventListener('pointermove',e=>{if(e.pointerId!==lid)return;api.look((e.clientX-lx)*1.15,(e.clientY-ly)*1.15);lx=e.clientX;ly=e.clientY;});for(const n of ['pointerup','pointercancel'])c.addEventListener(n,e=>{if(e.pointerId===lid)lid=null;});};
  U.apply=apply;return U;}
