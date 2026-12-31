/* ===== Ступени графики 0–6 =====
   0 — игра как есть (работает всегда), каждая следующая включается поверх.
   Переключение цифрами 0–6, выбор запоминается в браузере. */
export const STAGE_NAMES=['базовая','детали города','PBR и материалы','мокрая дорога и отражения','ночь, свечение, блум','объёмный свет и ливень','цвет как в кино'];
export const GFX={stage:6,max:6,hooks:[]};
// у каждой новой ступени свой ключ: после обновления игра открывается на самой новой
const KEY='ironconvoy.gfxStage.'+GFX.max;
try{const s=parseInt(localStorage.getItem(KEY),10);if(!isNaN(s))GFX.stage=Math.max(0,Math.min(s,GFX.max));}catch(e){}

/* Подписка на смену ступени: fn(n) вызывается сразу и при каждой смене. */
export function onStage(fn){GFX.hooks.push(fn);try{fn(GFX.stage);}catch(e){console.warn('ступень',e);}}

export function setStage(n,say){
  n=Math.max(0,Math.min(6,n|0));
  if(n>GFX.max){say&&say('Ступень '+n+' ещё не готова · сейчас '+GFX.max);n=GFX.max;}
  GFX.stage=n;try{localStorage.setItem(KEY,String(n));}catch(e){}
  for(const h of GFX.hooks){try{h(n);}catch(e){console.warn('ступень',e);}}
  say&&say('Графика: ступень '+n+' · '+STAGE_NAMES[n]);}

export function stageLine(){return 'графика: ступень '+GFX.stage+' · '+STAGE_NAMES[GFX.stage]+' (0–'+GFX.max+')';}
