/* ===== Карьера (ступени 10-11) =====
   Дело = генератор: каждый yield отдаёт шаг {desc,target,tick(dt)}. Шаг закончен, когда tick вернул не undefined.
   Здесь правила: ранги, уважение, косяки, память братьев, голосование, сохранение, выезд за ведущим.
   Мир игры приходит объектом W из index.html, сюжет лежит в story.js. Тест: tools/career-test.mjs. */
import {CHAPTERS,MISSIONS,EVENTS,WORKOFF,CLUBS,BRO,nameFor} from './story.js';
export const RANKS=['Никто','Одиночка','Хэнгэраунд','Проспект','Мембер','Офицер','Президент'];
export const SINS={over:'обогнал старшего',left:'бросил брата',quit:'ушёл с выезда',hit:'врезался в своего',vest:'потерял жилет'};
export const POSTS={captain:'Дорожный капитан',sergeant:'Сержант по оружию',treasurer:'Казначей'};
export const CKEY='ironconvoy.career.v1';
const fresh=()=>({v:1,ch:0,done:[],rank:0,club:'ic',resp:0,str:20,cash:200,sins:[],mem:{doc:0,shram:0,tihiy:0,kastet:0,bizon:0},why:{},mentor:'',post:'',flags:{},ups:{},dist:null,crew:0});
export function makeCareer(W){
  const C={on:false,S:fresh(),cur:null,step:null,peace:true,ride:null,over:0,offers:[]},$h=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);let gen=null,mis=null,cleanup=[],pauseT=0,evT=60,rating=null,pick=null;
  const nm=t=>C.S.ch<2&&!C.S.flags.joined?t:nameFor(C.S.club,t),who=w=>C.S.flags.joined?nameFor(C.S.club,BRO[w]||w):BRO[w]||w,save=()=>{try{W.store.setItem(CKEY,JSON.stringify({...C.S,dist:W.dist?.()}));}catch(e){}};C.save=save;
  C.load=()=>{try{const s=JSON.parse(W.store.getItem(CKEY));return s&&s.v===1?Object.assign(fresh(),s):null;}catch(e){return null;}};
  Object.defineProperty(C,'rank',{get:()=>C.S.rank});C.club=()=>CLUBS[C.S.club];
  /* --- шкалы --- */
  C.respect=v=>{C.S.resp=Math.max(0,C.S.resp+v);};
  C.sin=(k)=>{if(C.S.sins.length>=5||C.S.rank<2&&k!=='hit')return;C.S.sins.push(k);C.respect(-10);W.say('',`Косяк: ${SINS[k]}. Всего ${C.S.sins.length}`);save();};
  C.remember=(who,v,why)=>{C.S.mem[who]=(C.S.mem[who]||0)+v;if(why)C.S.why[who]=why;};
  C.has=f=>!!C.S.flags[f];
  /* --- что доступно сейчас --- */
  const ready=m=>!C.S.done.includes(m.id)&&(!m.club||m.club===C.S.club)&&(!m.post||m.post===C.S.post)&&(!m.need||m.need.every(k=>C.S.done.includes(k)))&&(!m.when||m.when(C.S));
  C.list=()=>{const L=MISSIONS.filter(m=>m.ch===C.S.ch&&ready(m)).map(m=>m.vote&&C.S.sins.length>=3?{...m,locked:'Сначала отработай косяки'}:m);if(C.S.sins.length)L.push({...WORKOFF[C.S.sins[0]],id:'sin:'+C.S.sins[0],ch:C.S.ch,work:C.S.sins[0]});if(C.event)L.push(C.event);return L;};
  const spotOf=m=>typeof m.at==='function'?m.at(A):W.spot(...(m.at||C.club().home));
  C.refresh=()=>{W.marks(C.offers=C.list().map(m=>({m,p:spotOf(m)})));};
  /* --- шаги --- */
  const A={W,C,get S(){return C.S;},get club(){return C.club();},
    say:(w,t)=>W.say(who(w),nm(t)),bro:k=>who(k),
    ask:(w,t,o)=>{let r;W.ask(who(w),nm(t),o.map(nm)).then(i=>r=i);return {desc:'',tick:()=>r};},
    wait:(s,o={})=>{let t=s;return {...o,left:()=>Math.ceil(t),tick:dt=>(t-=dt)<=0?true:o.fail?.()?C.fail(o.fail()):undefined};},
    go:(p,desc,o={})=>{p=Array.isArray(p)?W.spot(...p):p;let t=o.time;return {desc,foot:!!o.foot,target:()=>p,left:o.time?()=>Math.ceil(t):null,tick:dt=>{if(o.fail){const f=o.fail();if(f)return C.fail(f);}if(o.time&&(t-=dt)<=0)return C.fail(o.late||'Не успел');const a=W.actor();if($h(a,p)>(o.r||6))return;if(o.foot&&!W.foot())return void hint('Слезь с байка');if(o.stop&&W.speed()>1.2)return;return true;}};},
    until:(f,desc,o={})=>({desc,target:o.target||null,tick:dt=>{if(o.fail){const q=o.fail();if(q)return C.fail(q);}return f(dt)||undefined;}}),
    fight:(list,desc,o={})=>{const F=list.map(q=>W.foe({...q,p:Array.isArray(q.p)?W.spot(...q.p):q.p}));cleanup.push(()=>F.forEach(W.unfoe));return {desc,target:()=>{const f=F.find(q=>q.hp>0);return f||null;},left:()=>F.filter(q=>q.hp>0).length,tick:()=>{if(o.fail){const q=o.fail();if(q)return C.fail(q);}if(F.every(f=>f.hp<=0||f.gone))return {gone:F.filter(f=>f.gone).length};}};},
    /* ехать за ведущим. Возвращает долю времени на месте */
    ride:o=>{const R=C.ride=W.ride({club:C.club(),...o});cleanup.push(()=>{if(C.ride===R)C.ride=null;W.rideEnd(R,o.keep);});let on=0,all=0,ahead=0,away=0,warn=0,quit=false;return {ride:R,note:()=>R.note,desc:o.desc||'Держи своё место в строю',target:()=>o.aim?.()||(R.d>9?R.slot:null),left:null,
      tick:dt=>{const q=W.rideTick(R,dt);if(q.fin){R.hold=all?on/all:1;return {hold:R.hold,over:!!R.over};}if(o.each){const e=o.each(R,dt);if(e){C.ride=null;W.rideGo(R);return e;}}if(R.free>0){R.free-=dt;return;}if(R.moving){all+=dt;if(q.d<4.6)on+=dt;}
        if(q.ahead>1.5){ahead+=dt;if(ahead>1&&!warn){warn=1;A.say(o.leader,'Куда лезешь? Впереди едет старший.');}if(ahead>3.5&&!R.over){R.over=1;C.sin('over');}}else{ahead=Math.max(0,ahead-dt);if(ahead===0)warn=0;}
        if(q.d>70){away+=dt;if(away>14){C.sin('quit');return C.fail('Колонна ушла без тебя');}}else away=0;}};},
    lead:(ids,on=true)=>{W.lead(on?ids:[]);cleanup.push(()=>W.lead([]));},
    race:o=>{const R=W.rival({...o});cleanup.push(()=>W.rideEnd(R));const p=o.route[o.route.length-1];return {desc:o.desc,target:()=>R.next?.()||p,tick:dt=>{W.rideTick(R,dt);const me=R.done(W.actor());if(me&&!R.fin)return {win:true};if(R.fin)return {win:false};}};},
    prop:(k,p,h)=>{const o=W.prop(k,Array.isArray(p)?W.spot(...p):p,h);cleanup.push(()=>W.unprop(o));return o;},onEnd:f=>cleanup.push(f),
    pay:v=>{if(C.S.cash<v)return false;C.S.cash-=v;W.cash(C.S.cash);return true;},earn:v=>{C.S.cash+=v;W.cash(C.S.cash);},
    remember:(w,v,y)=>C.remember(w,v,y),has:k=>C.has(k),flag:(k,v=true)=>{C.S.flags[k]=v;},rank:n=>{C.S.rank=n;W.dress(C);},
    /* собрание: каждый решает по памяти */
    vote:function*(title,need,to){const V=['doc','shram','tihiy','kastet','bizon'].map(k=>{const m=C.S.mem[k]||0;return {k,name:who(k),yes:m>=0,why:nm(C.S.why[k])||(m>=0?'Возражений нет':'Мало тебя знаю')};}),yes=V.filter(v=>v.yes).length,ok=yes>=need;let r;
      W.church({title,name:C.club().name.toUpperCase(),votes:V,patch:to.patch(ok),end:ok?to.end:`Не хватило голоса. Против: ${V.filter(v=>!v.yes).map(v=>v.name).join(', ')}. Помоги им, и соберёмся снова.`,button:ok?'Надеть':'Понял'}).then(()=>r=true);yield {desc:'',tick:()=>r};
      if(!ok){for(const v of V)if(!v.yes){C.S.mem[v.k]=0;C.S.why[v.k]='Ты отработал';}C.S.flags.debt=(C.S.flags.debt||0)+1;}return ok;}};
  let hintT=0;const hint=t=>{if(W.now()>hintT){hintT=W.now()+4;W.toast(t);}};
  C.A=A;C.fail=why=>{C.failed=why||'Не вышло';return undefined;};C.hurt=()=>{if(mis)C.fail('Тебя вырубили');else{W.revive();}};
  const end=()=>{for(const f of cleanup.splice(0).reverse())try{f();}catch(e){console.warn('карьера',e);}C.ride=null;C.step=null;gen=null;};
  C.begin=m=>{if(mis)return;mis=m;C.cur=m;C.failed=null;W.marks([]);W.toast(nm(m.title));W.checkpoint();gen=m.run(A);next();};
  const next=v=>{let r;try{r=gen.next(v);}catch(e){console.warn('карьера: '+mis?.id,e);C.failed='Дело сорвалось';return;}if(r.done){finish(r.value);return;}C.step=r.value;};
  const finish=v=>{const m=mis;end();mis=null;C.cur=null;if(v===false){C.refresh();save();return;}
    if(m.work)C.S.sins.splice(C.S.sins.indexOf(m.work),1);else if(m.event){C.event=null;evT=90;}else C.S.done.push(m.id);
    C.respect(m.resp??20);if(m.str)C.S.str=Math.min(100,C.S.str+m.str);if(m.cash)A.earn(m.cash);W.toast(m.work?'Косяк отработан':'Сделано: '+nm(m.title));
    const ch=CHAPTERS[C.S.ch];if(ch.over(C.S)){C.S.ch++;const n=CHAPTERS[C.S.ch];if(n){n.enter?.(A);W.title('Глава '+C.S.ch,n.name,4);}}
    save();pauseT=2.2;};
  C.giveUp=()=>{if(!mis)return;const m=mis;end();mis=null;C.cur=null;if(C.S.rank>=3&&m.ride)C.sin('quit');C.refresh();};
  C.start=cont=>{C.S=cont&&C.load()||fresh();C.on=true;C.peace=C.S.rank<3;if(C.S.flags.passDone&&!C.S.done.includes('pass')){C.S.done.push('pass');C.respect(40);C.remember('tihiy',2,'Прошёл со мной перевал ночью');}W.cash(C.S.cash);W.dress(C);if(cont)W.arrive(C.S.ch===0?MISSIONS.find(m=>!C.S.done.includes(m.id))?.from||[-36,-36]:C.club().home,C.S);
    if(C.S.ch===0){const m=C.list().find(q=>!q.event&&!q.work);if(m)C.begin(m);}else C.refresh();W.title(CHAPTERS[C.S.ch]?.name||'Город твой','Глава '+C.S.ch,4);};
  C.tick=dt=>{if(!C.on)return;C.peace=mis?.quiet===false?false:C.S.rank<4||!!mis?.quiet;
    if(C.failed){const why=C.failed,m=mis;C.failed=null;end();mis=null;C.cur=null;W.revive();W.ask('',why,['Ещё раз','Позже']).then(i=>{if(i===0){W.restore();C.begin(m);}else{if(C.S.ch===0){W.restore();C.begin(m);}else{W.restore();C.refresh();}}});return;}
    if(mis&&C.step){const s=C.step,r=s.tick(dt);if(C.failed)return;if(r!==undefined&&C.step===s)next(r);return;}
    if(mis||W.talking())return;if(pauseT>0){pauseT-=dt;if(pauseT<=0){if(C.S.ch===0){const m=C.list()[0];if(m)C.begin(m);}else C.refresh();}return;}
    const a=W.actor();let bd=1e9;C.near=null;for(const o of C.offers){const d=$h(a,o.p);if(d<bd){bd=d;C.near=o;}}
    if(C.near&&bd<5&&W.speed()<1.5){const key=C.near.p.x+','+C.near.p.z,all=C.offers.filter(o=>$h(o.p,C.near.p)<3),L=all.filter(o=>!o.m.locked).map(o=>o.m);if(!L.length){hint(all[0].m.locked);return;}
      if(pick!==key){pick=key;const one=m=>W.ask(who(m.who||''),nm(m.offer||m.title),['Берусь','Не сейчас']).then(i=>{if(i===0)C.begin(m);});
        if(L.length===1)one(L[0]);else W.ask('','Что возьмёшь?',[...L.slice(0,4).map(m=>nm(m.title)),'Не сейчас']).then(i=>{const m=L[i];if(m&&i<4)one(m);});}}
    else if(bd>9)pick=null;
    if(!C.event&&C.S.ch>1&&(evT-=dt)<0){const E=EVENTS.filter(e=>!e.when||e.when(C.S)),e=E[Math.floor(W.rnd()*E.length)];evT=150;if(e){C.event={...e,id:'ev:'+e.id,event:true};C.refresh();W.toast('Событие: '+e.title);}}};
  C.target=()=>C.step?.target?C.step.target():mis?null:C.offers.length?(C.want&&C.offers.find(o=>o.m.id===C.want)||C.offers.reduce((b,o)=>!b||$h(o.p,W.actor())<$h(b.p,W.actor())?o:b,null)).p:null;
  C.jobs=()=>{const J=[];if(mis)J.push({title:nm(mis.title),desc:nm(C.step?.desc||''),state:'cur'});for(const o of C.offers)J.push({title:nm(o.m.title),desc:nm(o.m.locked||o.m.offer||'')});for(const id of C.S.done.slice(-6).reverse()){const m=MISSIONS.find(q=>q.id===id);if(m)J.push({title:nm(m.title),desc:'Сделано',state:'done'});}
    J.unshift({title:RANKS[C.S.rank]+(C.S.post?', '+POSTS[C.S.post].toLowerCase():''),desc:'Уважение братьев '+Math.round(C.S.resp)+'. Сила клуба '+Math.round(C.S.str)+'. '+(C.S.sins.length?'Косяки: '+C.S.sins.map(k=>SINS[k]).join(', '):'Косяков нет')});return J;};
  C.hud=()=>{const s=C.step,R=C.ride,n=s?.left?.(),o={title:mis?nm(mis.title):C.offers.length?'Дела ждут на карте':CHAPTERS[C.S.ch]?.name||'Город твой',desc:mis?nm(s?.note?.()||s?.desc||'')+(n!=null&&n>0&&n<999?' · '+n:''):C.near?nm(C.near.m.title):'',resp:C.S.resp};
    if(R&&R.form){o.form=R.form;o.formA=R.d<4.6?'Твоё место':'Догони своё место';o.formB=R.d<4.6?'Строй ровный':'Отстал на '+Math.round(R.d)+' м';}return o;};
  C.info=s=>s?[RANKS[s.rank]+(s.post?', '+POSTS[s.post].toLowerCase():''),'Глава '+s.ch+'. '+(CHAPTERS[s.ch]?.name||'Город твой')]:null;
  C.skip=()=>{if(C.step){const s=C.step;C.step={tick:()=>true};}};
  return C;}
