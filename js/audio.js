// 音はすべて WebAudio で合成している（外部素材なし）。
{
const A = window.Sound = { bgmVol:.6, seVol:.7 };
let cx, bgmBus, ambBus, seBus, rev, noise, track=null, timer=0, amb={}, curBgm="stop", curAmb="none";
const N = m => 440*Math.pow(2,(m-69)/12);

A.init = () => {
  if (cx) { if (cx.state==="suspended") cx.resume(); return; }
  const C = window.AudioContext||window.webkitAudioContext; if (!C) return;
  cx = new C();
  const master = cx.createDynamicsCompressor(); master.connect(cx.destination);
  bgmBus = cx.createGain(); ambBus = cx.createGain(); seBus = cx.createGain();
  for (const b of [bgmBus,ambBus,seBus]) b.connect(master);
  rev = cx.createConvolver();
  const len = cx.sampleRate*2.6, ir = cx.createBuffer(2,len,cx.sampleRate);
  for (let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8); }
  rev.buffer = ir; const rg=cx.createGain(); rg.gain.value=.32; rev.connect(rg); rg.connect(bgmBus);
  noise = cx.createBuffer(1,cx.sampleRate*4,cx.sampleRate);
  const nd = noise.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
  A.volumes(); const b=curBgm,a=curAmb; curBgm="stop"; curAmb="none"; A.bgm(b); A.amb(a);
};
A.volumes = () => { if(!cx) return; bgmBus.gain.value=A.bgmVol*.8; ambBus.gain.value=A.seVol*.55; seBus.gain.value=A.seVol; };
document.addEventListener("visibilitychange",()=>{ if(cx) document.hidden?cx.suspend():cx.resume(); });

function ep(f,t,dur,v,out){ // やわらかい電気ピアノ
  const g=cx.createGain(), lp=cx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=Math.min(4200,f*5);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.012); g.gain.exponentialRampToValueAtTime(v*.35,t+.5); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  for (const [m,a] of [[1,1],[2,.22],[3,.07],[1.003,.35]]){ const o=cx.createOscillator(), og=cx.createGain(); o.frequency.value=f*m; og.gain.value=a; o.connect(og); og.connect(lp); o.start(t); o.stop(t+dur+.05); }
  lp.connect(g); g.connect(out); g.connect(rev);
}
function pad(f,t,dur,v,out){
  const g=cx.createGain(), lp=cx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=700;
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+dur*.4); g.gain.linearRampToValueAtTime(0,t+dur*1.15);
  for(const d of [-4,5]){ const o=cx.createOscillator(); o.type="triangle"; o.frequency.value=f; o.detune.value=d; o.connect(lp); o.start(t); o.stop(t+dur*1.2); }
  lp.connect(g); g.connect(out); g.connect(rev);
}
// ch: 和音 / mel: [拍, 音, 長さ]
const T = {
  quiet:{bpm:58,beats:4,pad:.028,ch:[[45,60,64,67],[41,57,60,64],[48,55,59,64],[43,55,59,62]],mel:[[0,76,3],[3,74,1],[4,72,3],[8,71,2],[10,67,2],[13,69,3]]},
  walk:{bpm:84,beats:4,pad:0,ch:[[41,57,60,64],[40,55,59,62],[38,53,57,60],[43,53,59,62]],arp:1,mel:[[1,72,1],[2,76,1.5],[5,74,1],[6,71,1.5],[9,69,1],[10,72,1.5],[13,71,2]]},
  low:{bpm:48,beats:4,pad:.04,ch:[[38,57,60,65],[34,57,62,65],[36,55,58,64],[33,55,61,64]],mel:[[2,69,2],[7,65,1],[10,67,2]]},
  warm:{bpm:76,beats:3,pad:.018,ch:[[43,59,62,66],[40,59,62,67],[36,59,64,67],[38,57,60,66]],arp:1,mel:[[0,74,2],[2,71,1],[3,71,2],[6,72,1],[7,71,1],[8,67,1],[9,69,3]]},
  tense:{bpm:92,beats:4,pad:.03,pulse:1,ch:[[38,57,62],[38,58,62],[36,55,63],[37,57,61]],mel:[]},
  witch:{bpm:66,beats:3,pad:.03,ch:[[42,57,61,66],[38,57,62,66],[40,55,59,64],[37,56,59,65]],mel:[[0,81,1],[1,78,1],[2,73,1],[4,74,2],[6,79,1],[7,76,1],[8,71,1],[10,73,2]]},
  hana:{bpm:62,beats:3,pad:.03,ch:[[41,57,60,64],[43,59,62,67],[40,55,59,64],[45,60,64,67],[38,53,60,65],[43,53,59,62],[48,55,59,64],[48,55,60,64]],mel:[[0,76,2],[2,77,1],[3,79,2],[5,74,1],[6,76,2],[8,71,1],[9,72,3],[12,69,1],[13,72,1],[14,77,1],[15,76,2],[17,74,1],[18,76,3],[21,79,2]]}
};
A.bgm = name => {
  if (name===curBgm) return; curBgm=name; if(!cx) return;
  clearTimeout(timer);
  if (track){ const g=track; g.gain.cancelScheduledValues(cx.currentTime); g.gain.setTargetAtTime(0,cx.currentTime,.7); setTimeout(()=>g.disconnect(),5000); track=null; }
  const p=T[name]; if(!p) return;
  const out=track=cx.createGain(); out.connect(bgmBus); out.gain.value=0; out.gain.setTargetAtTime(1,cx.currentTime+.2,.8);
  const b=60/p.bpm; let t0=cx.currentTime+.5, n=0;
  const loop=()=>{
    const bars=p.ch.length, r=n++;
    p.ch.forEach((c,i)=>{
      const t=t0+i*p.beats*b, bar=p.beats*b;
      if(p.pad) c.slice(1).forEach(m=>pad(N(m),t,bar,p.pad,out));
      ep(N(c[0]),t,bar*1.1,.16,out);
      if(p.arp) for(let k=1;k<p.beats*2;k++) ep(N(c[1+(k-1)%(c.length-1)]),t+k*b/2,b*1.6,.05,out);
      else c.slice(1).forEach((m,k)=>ep(N(m),t+b*(.5+k*.12),bar,.055,out));
      if(p.pulse) for(let k=0;k<p.beats*2;k++) ep(N(c[0]-(k%2?0:0)),t+k*b/2,b*.4,.07,out);
    });
    if(r%3!==2) p.mel.forEach(([at,m,d])=>ep(N(m),t0+at*b+(Math.random()-.5)*.02,d*b*1.5,.085+Math.random()*.02,out));
    t0+=bars*p.beats*b; timer=setTimeout(loop,Math.max(0,(t0-cx.currentTime-1)*1000));
  }; loop();
};
const AMB={ rain:[[ "highpass",1800,.16],["lowpass",500,.10]], rainhard:[["highpass",1200,.30],["lowpass",700,.26]], city:[["lowpass",260,.42],["bandpass",900,.035]], train:[["lowpass",180,.8],["bandpass",420,.08]], aircon:[["lowpass",220,.28],["bandpass",120,.2]], birds:[["highpass",3000,.012]] };
A.amb = name => {
  if(name===curAmb) return; curAmb=name; if(!cx) return;
  if(amb.g){ const o=amb; o.g.gain.setTargetAtTime(0,cx.currentTime,.4); setTimeout(()=>{o.src.forEach(s=>s.stop());o.g.disconnect()},2600); clearInterval(o.iv); }
  amb={}; const p=AMB[name]; if(!p) return;
  const g=cx.createGain(); g.gain.value=0; g.gain.setTargetAtTime(1,cx.currentTime,.6); g.connect(ambBus);
  const src=p.map(([type,f,v])=>{ const s=cx.createBufferSource(); s.buffer=noise; s.loop=true; const q=cx.createBiquadFilter(); q.type=type; q.frequency.value=f; const h=cx.createGain(); h.gain.value=v; s.connect(q);q.connect(h);h.connect(g); s.start(0,Math.random()*3); return s; });
  let iv=0;
  if(name==="train") iv=setInterval(()=>{ if(cx.state==="running") for(const d of [0,.16]) nz(cx.currentTime+d,.09,"lowpass",300,.5,g); },1500);
  if(name==="birds") iv=setInterval(()=>{ if(cx.state!=="running"||Math.random()<.5) return; const t=cx.currentTime; for(let i=0;i<3;i++) tone(3200+Math.random()*900,t+i*.12,.07,.025,"sine",g); },1700);
  amb={g,src,iv};
};
function tone(f,t,d,v,type="sine",out=seBus,f2){ const o=cx.createOscillator(),g=cx.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+.02); }
function nz(t,d,type,f,v,out=seBus,f2){ const s=cx.createBufferSource(); s.buffer=noise; const q=cx.createBiquadFilter(); q.type=type; q.frequency.setValueAtTime(f,t); if(f2)q.frequency.exponentialRampToValueAtTime(f2,t+d); const g=cx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+Math.min(.02,d/4)); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(q);q.connect(g);g.connect(out); s.start(t,Math.random()*2); s.stop(t+d+.05); }
const SE={
  cat:t=>{tone(620,t,.32,.09,"sawtooth",seBus,880);tone(880,t+.18,.3,.06,"triangle",seBus,520)},
  brake:t=>{nz(t,1.1,"bandpass",2600,.7,seBus,900);tone(1900,t,.9,.06,"sawtooth",seBus,1100)},
  monitor:t=>{for(let i=0;i<4;i++)tone(990,t+i*1.05,.12,.09)},
  whistle:t=>{tone(2350,t,.16,.05,"square");tone(2350,t+.24,.3,.05,"square")},
  shutter:t=>{nz(t,.05,"highpass",2500,.5);nz(t+.09,.06,"highpass",1800,.4)},
  door:t=>{nz(t,.18,"lowpass",420,1.1);nz(t+.3,.12,"lowpass",260,.9)},
  coins:t=>{for(let i=0;i<5;i++)tone(2600+Math.random()*1500,t+i*.11,.12,.05,"triangle");nz(t+.8,.12,"lowpass",700,.8)},
  pen:t=>{for(let i=0;i<9;i++)nz(t+i*.17+Math.random()*.05,.09+Math.random()*.06,"bandpass",3800+Math.random()*900,.11)},
  automatic:t=>{tone(784,t,.4,.08);tone(622,t+.32,.7,.08)},
  elevator:t=>{tone(1046,t,.9,.08)},
  bell:t=>{tone(2093,t,2.4,.07);tone(3140,t,1.6,.03)},
  trainpass:t=>{nz(t,3.6,"lowpass",220,1.7,seBus,900);for(let i=0;i<14;i++)nz(t+.6+i*.2,.08,"lowpass",420,.7)},
  tap:t=>tone(520,t,.05,.025),
  page:t=>nz(t,.16,"highpass",2600,.14)
};
A.se = name => { if(cx && SE[name]) SE[name](cx.currentTime+.01); };
}
