/* ===== Звук шин (0.50) =====
   Общий выход с ограничителем: сумма звуков не уходит в перегруз.
   Шипение на мокрой дороге и визг в заносе собраны из шума, файлы не нужны. */
export function masterOut(ac){const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.knee.value=8;c.ratio.value=14;c.attack.value=.003;c.release.value=.18;
  const g=ac.createGain();g.gain.value=.82;c.connect(g);g.connect(ac.destination);c.vol=g;return c;}
export function buildTyres8(ac,out){
  const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const src=ac.createBufferSource();src.buffer=b;src.loop=true;
  const flt=(type,f,q,to)=>{const n=ac.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;src.connect(n);n.connect(to);return n;};
  const gain=()=>{const g=ac.createGain();g.gain.value=0;g.connect(out);return g;};
  const hiss=gain(),sq=gain(),h=flt('bandpass',2600,.55,hiss),pre=ac.createGain();pre.gain.value=14;pre.connect(sq);
  const a=flt('bandpass',900,26,pre),c=flt('bandpass',1370,30,pre);
  const o=ac.createOscillator(),og=ac.createGain();o.type='triangle';o.frequency.value=900;og.gain.value=.30;o.connect(og);og.connect(sq);
  const w=ac.createOscillator(),wg=ac.createGain();w.frequency.value=17;wg.gain.value=38;w.connect(wg);for(const p of [o.frequency,a.frequency,c.frequency])wg.connect(p);
  src.start();o.start();w.start();
  return {set({speed,wet,drift,dry,muted}){const t=ac.currentTime,v=Math.min(1,Math.abs(speed)/30);
    hiss.gain.setTargetAtTime(muted?0:wet*v*(.06+.22*v),t,.12);h.frequency.setTargetAtTime(1700+2300*v,t,.15);
    const k=muted?0:Math.min(1,Math.max(0,drift))*dry*Math.min(1,Math.abs(speed)/7);sq.gain.setTargetAtTime(k*.22,t,k?.05:.09);
    const f=760+330*v+110*k;o.frequency.setTargetAtTime(f,t,.1);a.frequency.setTargetAtTime(f,t,.1);c.frequency.setTargetAtTime(f*1.51,t,.1);}};}
