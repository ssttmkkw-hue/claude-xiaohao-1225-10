// 東京ブルース ノベルエンジン。台本の書き方は docs/05_剧本格式.md。
{
const $ = s => document.querySelector(s), G=$("#game"), S=window.Sound, B=window.Backdrop;
const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const mem = {}; // localStorage が使えない環境でも落ちないように
const store = { get(k,d){ try{ const v=localStorage.getItem("tb.koromo."+k); return v?JSON.parse(v):d }catch{ return mem[k]??d } }, set(k,v){ mem[k]=v; try{ localStorage.setItem("tb.koromo."+k,JSON.stringify(v)) }catch{} } };

/* ---------- 台本を命令列にする ---------- */
const NAMES = { "みゆ":"miyu","美裕":"miyu","少女":"miyu","こはね":"kohane","早川":"rin","警官":"rin","クセーニャ":"ksenia", "藤井":"fujii", "大塚":"otsuka", "母親":"haha" };
const ops=[], chapters=[];
for (const {id,body} of SCENARIO) {
  const L=body.split("\n"), ifs=[]; let i=0, n=0;
  const push=o=>{ o.key=id+":"+(n++); ops.push(o); return o; };
  const block=()=>{ const b=[]; while(++i<L.length && L[i].trim()!=="@end") b.push(L[i]); return b; };
  chapters.push({id,at:ops.length});
  for(;i<L.length;i++){
    const l=L[i].trim(); if(!l||l[0]===";") continue;
    if(l[0]==="@"){
      const [,c,a]=l.match(/^@(\S+)\s*(.*)$/);
      if(c==="phone"||c==="letter"||c==="note") push({t:c,a,b:block()});
      else if(c==="if"){ const [k,v]=a.split("="); ifs.push(push({t:"if",k:k.trim(),v:v.trim()})); }
      else if(c==="else"){ const j=push({t:"jump"}); ifs.pop().to=ops.length; ifs.push(j); }
      else if(c==="endif") ifs.pop().to=ops.length;
      else push({t:c,a});
    } else if(l==="?"){
      const o=[]; while(/^\* /.test((L[i+1]||"").trim())){ const [,s,k,v]=L[++i].trim().match(/^\* (.+?) => (\w+)=(\w+)$/); o.push({s,k,v}); }
      push({t:"choice",o});
    } else {
      const m=l.match(/^([^「『（\s]{1,8})([「『].*[」』])$/);
      push(m?{t:"say",who:m[1],s:m[2]}:{t:"say",who:"",s:l});
    }
  }
  if(ifs.length) console.error("@if が閉じていない:",id);
}
const find = key => { const i=ops.findIndex(o=>o.key===key); return i<0?null:i; };

/* ---------- 状態 ---------- */
const blank = () => ({pc:0,flags:{},notes:{},chap:"",bg:"black",amb:"none",bgm:"stop",chars:{},cg:"none",form:"none",pov:""});
let st=blank(), log=[], token=0, wake=null, auto=false, skip=false, running=false, startedAt=0;
const cfg=Object.assign({text:32,wait:1500,bgm:.6,se:.7,unread:false},store.get("cfg",{}));
const read=new Set(store.get("read",[]));
S.bgmVol=cfg.bgm; S.seVol=cfg.se;
const saveCfg=()=>{ store.set("cfg",cfg); S.bgmVol=cfg.bgm; S.seVol=cfg.se; S.volumes(); };

/* ---------- 表示 ---------- */
let front="A";
async function bg(id){ st.bg=id; const nx=front==="A"?"B":"A", cv=$("#bg"+nx); await B.paint(cv,id); if(st.bg!==id) return; $("#bg"+front).classList.remove("on"); cv.classList.add("on"); front=nx; rain(); }
// 立ち絵の倍率。h: 横長画面, p: 縦長画面（どちらも画面の高さに対する%）
const SPR={ miyu:{h:158,t:9,p:100,tp:15}, rin:{h:160,t:8,p:102,tp:14}, ksenia:{h:150,t:3,p:98,tp:11}, margaret:{h:138,t:2,p:92,tp:10}, kohane:{h:146,t:9,p:88,tp:17} };
const svg={cat:B.cat,kohane:B.kohane};
const asset=(k,id)=>ASSETS[k]?.[id];
const HIDE_IF_MISSING=new Set(["rin@off","miyu@coat"]); // 制服の絵で代用すると本文と食い違うもの
const charFile=id=>{ const [base,exp]=id.split("@"); return (exp&&asset("char",base+"_"+exp))||(HIDE_IF_MISSING.has(id)?"":asset("char",base)||(svg[base]?"svg:"+base:"")); };
function chars(map){
  st.chars=map; const box=$("#chars"), left=new Set(box.children);
  for(const [id,pos] of Object.entries(map)){
    const base=id.split("@")[0], f=charFile(id); if(!f) continue;
    let e=[...box.children].find(x=>x.dataset.file===f&&left.has(x)); // 同じ絵なら使い回す
    if(!e){
      e=document.createElement("div"); e.className="ch"; e.dataset.file=f; const z=SPR[base];
      if(z) e.style.cssText=`--h:${z.h}%;--t:${z.t}%;--hp:${z.p}%;--tp:${z.tp}%`;
      e.innerHTML=f.startsWith("svg:")?svg[base]():`<img alt="" src="assets/char/${f}">`; box.append(e); e.offsetWidth; requestAnimationFrame(()=>e.classList.add("on"));
    }
    left.delete(e); e.dataset.id=base; e.dataset.pos=pos;
  }
  for(const e of left){ e.classList.remove("on"); e.dataset.file=e.dataset.id=""; setTimeout(()=>e.remove(),500); }
}
function parseChars(a){ const m={}; if(a!=="none") for(const p of a.split(/\s+/)){ const [id,pos="C"]=p.split(":"); m[id]=pos; } return m; }
function focus(who){ const live=[...$("#chars").children].filter(e=>e.dataset.id); const id=NAMES[who]||(/^(マルゲリータ|猫)$/.test(who)?(st.chars.margaret?"margaret":"cat"):""); const here=live.some(e=>e.dataset.id===id); for(const e of live) e.classList.toggle("dim",here&&live.length>1&&e.dataset.id!==id); }
function cg(id){ st.cg=id; const e=$("#cg"); if(id==="none"){ e.classList.remove("on"); return; }
  const f=asset("cg",id), F=B.flower;
  const h=f?`<img alt="" src="assets/cg/${f}">`:({charms:`<div class="pair">${F(4)}${F(5)}</div>`,hands:`<div class="print"><div>${F(5)}${F(4)}</div></div>`,charm5:`<div class="one">${F(5)}</div>`})[id];
  if(!h){ e.classList.remove("on"); return; } e.innerHTML=h; e.classList.add("on"); }
const sheet=(f)=>`<div class="sheet${f.hand?" hand":""}"><h3>${esc(f.title)}</h3><dl>${f.rows.map(([a,b,c=""])=>`<div class="${c}"><dt>${esc(a)}</dt><dd>${esc(b).replace("-裕",()=>hen("裕",false))}</dd></div>`).join("")}</dl></div>`;
function form(id){ st.form=id; const e=$("#prop"); if(id==="none"||!PROPS[id]){ e.classList.remove("on"); return; } e.innerHTML=sheet(PROPS[id]); e.classList.add("on"); }
function pov(n){ st.pov=n; G.dataset.pov=n?1:0; $("#povtag").hidden=!n; $("#povtag").textContent=n; }
// 裕・衤は字形を「点」と「それ以外」に分けて持っている。"-裕" は点の足りない、ない字。
const hen=(c,dot=true)=>`<svg class="g" viewBox="0 0 1000 1000" role="img" aria-label="${dot?c:"点がひとつ足りない字"}"><path fill="currentColor" d="${GLYPHS[c].base}"/>${dot?`<path class="dot" d="${GLYPHS[c].dot}"/>`:`<circle class="miss" cx="375" cy="478" r="92"/>`}</svg>`;
const glyph=s=>{ let o="",m=false; for(const c of s){ if(c==="-"){m=true;continue} o+=GLYPHS[c]?hen(c,!m):`<span class="k">${esc(c)}</span>`; m=false; } return o; };
function kanji(a){ const e=$("#kanji"); if(!a){ e.classList.remove("on"); return; } const p=a.split("|").filter(Boolean); e.classList.toggle("long",/[A-Za-z]/.test(a)); e.innerHTML=p.map(x=>`<span>${glyph(x)}</span>`).join(""); e.classList.add("on"); }
function toast(s){ const t=$("#toast"); t.textContent=s; t.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("on"),1400); }

// 雨
let rainOn=0; const drops=[];
function rain(){ const want=/_rain$/.test(st.bg)?1:0; const c=$("#rain"); if(!want){ rainOn=0; return; } if(rainOn) return; rainOn=1;
  if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const x=c.getContext("2d"); drops.length=0; for(let i=0;i<150;i++) drops.push([Math.random(),Math.random(),.5+Math.random()]);
  const f=()=>{ const w=c.width=c.clientWidth,h=c.height=c.clientHeight; if(!rainOn){ x.clearRect(0,0,w,h); return; } x.strokeStyle="#cfd8ea40"; x.lineWidth=1.1; x.beginPath(); for(const d of drops){ d[1]+=.022*d[2]; if(d[1]>1){d[1]=-.05;d[0]=Math.random()} const X=d[0]*w,Y=d[1]*h; x.moveTo(X,Y); x.lineTo(X-h*.006,Y+h*.05*d[2]); } x.stroke(); requestAnimationFrame(f); }; f(); }

/* ---------- 進行 ---------- */
const until = () => new Promise(r=>{ wake=()=>{ wake=null; r(); }; });
let typing=null;
async function type(s,seen,my){
  const T=$("#text"), cs=[...s]; $("#box").classList.remove("done");
  if(skip||cfg.text>=100){ T.textContent=s; return; }
  let done=false; typing=()=>{done=true};
  T.innerHTML=`<span></span><span class="rest"></span>`; const [a,b]=T.children; const t0=performance.now();
  while(!done&&my===token){ let budget=(performance.now()-t0)*cfg.text/1000, n=0; for(;n<cs.length;n++){ budget-=/[。、…！？]/.test(cs[n])?2.2:1; if(budget<0) break; } a.textContent=cs.slice(0,n).join(""); b.textContent=cs.slice(n).join(""); if(n>=cs.length) break; await new Promise(requestAnimationFrame); }
  typing=null; if(my===token) T.textContent=s;
}
async function fullscreen(html,cls="",min=0){ const f=$("#full"); f.className=cls; f.innerHTML=html; f.hidden=false; f.scrollTop=0; await sleep(min); await (skip?sleep(350):until()); f.hidden=true; f.innerHTML=""; }
const EX={
  async say(o,my){
    const seen=read.has(o.key); if(skip&&!seen&&!cfg.unread){ setSkip(false); toast("ここから未読"); }
    kanjiMaybeClear();
    $("#box").hidden=false; $("#who").textContent=o.who; focus(o.who); 
    log.push([o.who,o.s]); if(log.length>300) log.shift(); snapshot(o);
    await type(o.s,seen,my); if(my!==token) return;
    read.add(o.key); if(read.size%12===0) store.set("read",[...read]);
    $("#box").classList.add("done");
    if(skip) return sleep(45);
    if(auto){ const t=cfg.wait+[...o.s].length*62; return Promise.race([until(),sleep(t).then(()=>{ if(!auto) return until(); })]); }
    return until();
  },
  async bg(o){ const p=bg(o.a); $("#box").hidden=true; kanji(""); await p; if(!skip) await sleep(650); },
  async wait(o){ if(skip) return; $("#box").hidden=true; await Promise.race([sleep(+o.a),until()]); wake=null; },
  char(o){ chars(parseChars(o.a)); }, cg(o){ cg(o.a); return skip?0:sleep(500); },
  bgm(o){ st.bgm=o.a; S.bgm(o.a); }, amb(o){ st.amb=o.a; S.amb(o.a); }, se(o){ if(!skip) S.se(o.a); },
  async kanji(o){ $("#box").hidden=true; kanji(o.a); await sleep(skip?50:500); if(!skip) await until(); },
  async form(o){ if(o.a==="puzzle") return puzzle(); form(o.a); if(o.a!=="none"&&!skip){ $("#box").hidden=true; await sleep(700); await until(); } },
  pov(o){ pov(o.a); },
  async phone(o){ $("#box").hidden=true; const m=o.b.map(l=>l.trim()).filter(Boolean); m.forEach(l=>log.push([l[0]===">"?"悠（LINE）":o.a+"（LINE）",l.slice(1)])); await fullscreen(`<div class="phone"><h4>${esc(o.a)}</h4>${m.map(l=>`<p class="${l[0]===">"?"me":""}">${esc(l.slice(1))}</p>`).join("")}</div>`,"clear",300); },
  async letter(o){ $("#box").hidden=true; const t=o.b.join("\n").trim(); log.push(["手紙",t]); S.se("page"); await fullscreen(`<div class="letter">${t.split(/\n+/).map(x=>`<p>${esc(x.trim())}</p>`).join("")}</div>`,"clear",600); },
  async chapter(o){ const [n,t,m]=o.a.split("|"); st.chap=n+"　"+t; $("#box").hidden=true; chars({}); cg("none"); form("none"); kanji(""); pov(""); autosave(ops[st.pc].key); store.set("read",[...read]); await fullscreen(`<div class="chap"><span>${esc(n)}</span><b>${esc(t)}</b><span>${esc(m||"")}</span></div>`,"",skip?0:700); },
  async titlecard(){ $("#box").hidden=true; S.bgm("hana"); st.bgm="hana"; await fullscreen(`<div class="chap"><span>東京ブルース　新宿篇</span><b>ころもへん</b></div>`,"",1200); },
  async choice(o,my){ setSkip(false); const e=$("#choices"); $("#box").hidden=true; snapshot(o);
    e.innerHTML=o.o.map((c,i)=>`<button data-i="${i}">${esc(c.s)}</button>`).join(""); e.hidden=false;
    const i=await new Promise(r=>{ EX.pick=r; e.onclick=ev=>{ const b=ev.target.closest("button"); if(b) r(+b.dataset.i); }; }); EX.pick=null; e.hidden=true; if(my!==token) return;
    const c=o.o[i]; st.flags[c.k]=c.v; log.push(["選択",c.s]); S.se("tap"); },
  async note(o,my){ setSkip(false); $("#box").hidden=true; snapshot(o); const ls=o.b.map(l=>l.trim().replace(/^\* /,"")).filter(Boolean); const f=$("#full"); f.className="clear"; f.innerHTML=`<div class="note"><h3>ノート。今日の一行</h3>${ls.map((l,i)=>`<button data-i="${i}">${esc(l)}</button>`).join("")}</div>`; f.hidden=false; S.se("page");
    const i=await new Promise(r=>{ EX.pick=r; f.onclick=ev=>{ const b=ev.target.closest("button"); if(b) r(+b.dataset.i); }; }); EX.pick=null; f.onclick=null; if(my!==token) return; f.hidden=true; st.notes[o.a]=ls[i]; log.push(["ノート",ls[i]]); S.se("pen"); },
  async notebook(){ $("#box").hidden=true; const n=Object.entries(st.notes); if(!n.length) return; await fullscreen(`<div class="note"><h3>ノートより</h3>${n.map(([,l],i)=>`<p style="animation-delay:${.6+i*1.1}s">${esc(l)}</p>`).join("")}</div>`,"",Math.min(2500,skip?0:2500)); },
  async credits(){ store.set("cleared",true); await fullscreen(`<div class="credits"><b>ころもへん</b><br>東京ブルース　新宿篇<br><br>原案・人物設定　東京ブルース企画<br>立ち絵　Codex<br>脚本・演出・プログラム・音　Claude<small>この物語はフィクションです。登場する人物・店・事件は架空のものです。<br><br>帰る場所がない、だれかに話したいというとき。<br>児童相談所　189<br>チャイルドライン（18歳まで）　0120-99-7777<br>警察相談専用電話　#9110<br>本名を言わなくても、話せます。</small></div>`,"",1500); },
  async end_title(){ store.set("read",[...read]); token++; running=false; await sleep(600); title(); }
};
const kanjiMaybeClear=()=>kanji("");

async function run(){ const my=++token; running=true; $("#bar").hidden=false;
  while(st.pc<ops.length&&my===token){ const o=ops[st.pc]; TB.trace?.(o.key);
    if(o.t==="if"){ st.pc=st.flags[o.k]===o.v?st.pc+1:o.to; continue; }
    if(o.t==="jump"){ st.pc=o.to; continue; }
    if(!EX[o.t]){ console.error("未知の命令",o); st.pc++; continue; }
    await EX[o.t](o,my); if(my!==token) return; st.pc++; } }

/* ---------- 特徴の欄 ---------- */
async function puzzle(){
  setSkip(false); $("#box").hidden=true; snapshot(ops[st.pc]); const P=PUZZLE, put={}; let sel=null, msg=P.lead;
  const f=$("#full"); f.className="clear"; f.hidden=false; const my=token;
  await new Promise(done=>{
    const draw=()=>{ const need=P.slots.filter(s=>!s.free).every(s=>put[s.id]); if(need&&!put.biko&&msg===P.lead) msg=P.bikoAsk;
      f.innerHTML=`<div class="puz"><p class="say">${esc(msg)}</p><div class="cards"><h3>${esc(P.title)}</h3>${P.cards.map(c=>{const u=Object.values(put).includes(c.id);return `<button data-c="${c.id}" class="${sel===c.id?"sel":""}${u?" used":""}" ${u?"disabled":""} aria-pressed="${sel===c.id}">${esc(c.text)}</button>`}).join("")}</div><div class="sheet"><h3>特徴</h3>${P.slots.map(s=>`<button class="slot${sel?" hot":""}" data-s="${s.id}"><span>${esc(s.label)}</span><em>${esc(P.cards.find(c=>c.id===put[s.id])?.text||"")}</em></button>`).join("")}</div><button class="go" ${need&&put.biko?"":"disabled"}>${esc(P.done)}</button></div>`; };
    f.onclick=e=>{ const c=e.target.closest("[data-c]"), s=e.target.closest("[data-s]");
      if(my!==token) return done();
      if(c){ sel=sel===c.dataset.c?null:c.dataset.c; msg=P.lead; S.se("tap"); draw(); f.querySelector(`[data-c="${c.dataset.c}"]`)?.focus({preventScroll:true}); }
      else if(s){ const o=P.slots.find(x=>x.id===s.dataset.s); if(!sel){ if(put[o.id]){ delete put[o.id]; msg=P.lead; draw(); } return; } if(o.ok.includes(sel)){ put[o.id]=sel; msg=P.lead; S.se("pen"); } else msg=P.wrong[o.id]; sel=null; draw(); }
      else if(e.target.closest(".go:not(:disabled)")) done(); };
    draw(); });
  if(my!==token) return; f.onclick=null; f.hidden=true; st.flags.biko=put.biko;
}

/* ---------- セーブ ---------- */
let snap=null;
function snapshot(o){ snap={key:o.key,flags:{...st.flags},notes:{...st.notes},chap:st.chap,view:{bg:st.bg,amb:st.amb,bgm:st.bgm,chars:{...st.chars},cg:st.cg,form:st.form,pov:st.pov},text:(o.who||"")+(o.s||"（選択）"),log:log.slice(-60),at:Date.now()}; window.__snap=snap; }
function autosave(key){ snapshot({key,s:st.chap}); snap.text="章のはじめ"; store.set("save.auto",snap); }
const saveTo=i=>{ if(!snap) return; store.set("save."+i,snap); toast("セーブしました"); };
function loadFrom(d){ if(!d) return; token++; wake=null; typing=null; setAuto(false); setSkip(false); let pc=find(d.key); if(pc==null) pc=chapters.find(c=>c.id===d.key.split(":")[0])?.at??0;
  st=Object.assign(blank(),{pc,flags:{...d.flags},notes:{...d.notes},chap:d.chap}); log=(d.log||[]).slice(); if(ops[pc].t==="say") log.pop();
  clear(); const v=d.view; bg(v.bg); chars(v.chars); cg(v.cg); form(v.form); pov(v.pov); st.amb=v.amb; st.bgm=v.bgm; S.amb(v.amb); S.bgm(v.bgm); snap=d; run(); }
function clear(){ $("#title")?.remove(); closePanel(); for(const s of ["#full","#choices","#box"]) $(s).hidden=true; $("#full").onclick=null; $("#full").innerHTML=""; kanji(""); cg("none"); form("none"); pov(""); $("#chars").innerHTML=""; }

/* ---------- 画面 ---------- */
function title(){
  st=blank(); clear(); $("#bar").hidden=true; S.bgm("hana"); S.amb("none"); snap=null; const a=store.get("save.auto"), any=a||[...Array(12).keys()].some(i=>store.get("save."+i));
  const t=document.createElement("div"); t.id="title"; t.innerHTML=`<div class="rad" aria-hidden="true">${hen("衤")}</div><div class="txt"><h1>東京ブルース　新宿篇</h1><h2>ころもへん</h2><button data-t="new">はじめから</button><button data-t="cont" ${a?"":"disabled"}>つづきから</button><button data-t="load" ${any?"":"disabled"}>ロード</button><button data-t="menu">設定</button></div>`;
  t.onclick=async e=>{ const k=e.target.dataset?.t; S.init(); if(k==="new"){ t.style.pointerEvents="none"; await begin(); } if(k==="cont") loadFrom(store.get("save.last")||a); if(k==="load") panel("load"); if(k==="menu") panel("menu"); };
  G.append(t);
}
async function begin(){ st=blank(); log=[]; clear(); wake=null; $("#bar").hidden=true; const my=++token;
  await fullscreen(`<div class="credits"><small>この作品には、家出、未成年者の被害、友人との死別についての描写があります。<br>くわしい場面は描いていませんが、つらいときは無理をせず、いつでも中断してください。<br><br>音が出ます。</small></div>`,"",500); if(my===token) run(); }
let panelFrom=null;
function panel(k){ const p=$("#panel"); if(p.hidden) panelFrom=document.activeElement; setAuto(false); setSkip(false); p.hidden=false; const H=t=>`<header><h3>${t}</h3><button data-x>閉じる</button></header>`;
  if(k==="log") p.innerHTML=`<div class="in">${H("履歴")}<div class="log">${log.map(([w,s])=>`<p><b>${esc(w)}</b><span>${esc(s)}</span></p>`).join("")}</div></div>`, p.scrollTop=p.scrollHeight;
  if(k==="save"||k==="load"){ const list=k==="load"?["auto","last",...Array(12).keys()]:[...Array(12).keys()];
    p.innerHTML=`<div class="in">${H(k==="save"?"セーブ":"ロード")}<div class="slots">${list.map(i=>{const d=store.get("save."+i);const nm=i==="auto"?"章のはじめ":i==="last"?"最後に読んだところ":"No."+(i+1);return `<button data-slot="${i}" ${k==="load"&&!d?"disabled":""}><small>${nm}</small>${d?`<b style="font-weight:500">${esc(d.chap)}</b><span>${esc(d.text)}</span><small>${new Date(d.at).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</small>`:`<span>（空き）</span>`}</button>`}).join("")}</div></div>`;
    p.onclick=e=>{ if(e.target.closest("[data-x]")) return closePanel(); const b=e.target.closest("[data-slot]"); if(!b) return; const i=b.dataset.slot; if(k==="save"){ saveTo(i); panel("save"); } else loadFrom(store.get("save."+i)); }; p.querySelector("[data-x]").focus(); return; }
  if(k==="menu") p.innerHTML=`<div class="in">${H("設定")}<div class="set">
    <label>文字の速さ<input id="c-text" type="range" min="12" max="100" value="${cfg.text}"></label>
    <label>オートの間<input id="c-wait" type="range" min="400" max="4000" step="100" value="${cfg.wait}"></label>
    <label>音楽<input id="c-bgm" type="range" min="0" max="1" step=".05" value="${cfg.bgm}"></label>
    <label>効果音・環境音<input id="c-se" type="range" min="0" max="1" step=".05" value="${cfg.se}"></label>
    <label>未読もスキップ<input id="c-unread" type="checkbox" ${cfg.unread?"checked":""}></label>
    ${running?`<button data-home>タイトルにもどる</button>`:""}
    <p>進む　クリック / Enter / Space<br>履歴　↑ / ホイール上　　オート　A　　スキップ　S / Ctrl長押し<br>文字を消す　H / 右クリック　　セーブ　Q　　ロード　L　　設定　Esc</p></div></div>`;
  p.oninput=e=>{ const k=e.target.id.slice(2); cfg[k]=e.target.type==="checkbox"?e.target.checked:+e.target.value; saveCfg(); };
  p.onclick=e=>{ if(e.target.closest("[data-x]")) closePanel(); if(e.target.closest("[data-home]")){ keepLast(); token++; running=false; title(); } };
  p.querySelector("[data-x]").focus({preventScroll:true}); }
function closePanel(){ const p=$("#panel"); if(p.hidden) return; p.hidden=true; p.innerHTML=""; panelFrom?.focus?.({preventScroll:true}); }
function setAuto(v){ if(auto===v) return; auto=v; $("[data-act=auto]").classList.toggle("on",v); if(v&&!typing) wake?.(); }
function setSkip(v){ if(skip===v) return; skip=v; $("[data-act=skip]").classList.toggle("on",v); if(v){ typing?.(); wake?.(); } }
function next(){ if(G.classList.contains("hideui")) return G.classList.remove("hideui"); if(skip) return setSkip(false); if(typing) return typing(); wake?.(); }
const keepLast=()=>{ if(running&&snap) store.set("save.last",snap); store.set("read",[...read]); };
addEventListener("pagehide",keepLast); document.addEventListener("visibilitychange",()=>{ if(document.hidden) keepLast(); });

/* ---------- 入力 ---------- */
G.addEventListener("click",e=>{ S.init(); const b=e.target.closest("#bar button"); if(b){ const a=b.dataset.act; b.blur(); if(a==="auto") return setAuto(!auto); if(a==="skip") return setSkip(!skip); return panel(a); }
  if(e.target.closest("button,#panel,#title,#choices")||!running&&$("#full").hidden) return; if(!$("#full").hidden&&$("#full").onclick) return; next(); });
G.addEventListener("contextmenu",e=>{ if(running&&$("#panel").hidden){ e.preventDefault(); G.classList.toggle("hideui"); } });
G.addEventListener("wheel",e=>{ if(running&&$("#panel").hidden&&$("#full").hidden&&e.deltaY<-20) panel("log"); },{passive:true});
addEventListener("keydown",e=>{ S.init(); const open=!$("#panel").hidden; if(e.key==="Escape") return open?closePanel():running&&panel("menu"); if(open) return;
  if(/^[1-9]$/.test(e.key)&&EX.pick){ const n=(!$("#choices").hidden?$("#choices"):$("#full")).querySelectorAll("button").length; if(+e.key<=n) EX.pick(+e.key-1); return; }
  if((e.key==="Enter"||e.key===" ")){ if(document.activeElement?.tagName==="BUTTON") return; e.preventDefault(); if(!e.repeat&&!$("#title")) next(); return; }
  if(!running) return; const k=e.key.toLowerCase(); if(k==="a") setAuto(!auto); if(k==="s") setSkip(!skip); if(k==="h") G.classList.toggle("hideui"); if(k==="q") panel("save"); if(k==="l") panel("load"); if(k==="arrowup") panel("log"); if(e.key==="Control") setSkip(true); });
addEventListener("keyup",e=>{ if(e.key==="Control") setSkip(false); });
let rz; addEventListener("resize",()=>{ clearTimeout(rz); rz=setTimeout(()=>{ B.paint($("#bg"+front),st.bg); },200); });

window.TB={ops,chapters,get st(){return st},cfg,loadFrom,jump(id){ loadFrom({key:id+":0",flags:{ch1:"daijobu",stay:"always",biko:"pudding",...st.flags},notes:st.notes,chap:"",view:{bg:"black",amb:"none",bgm:"stop",chars:{},cg:"none",form:"none",pov:""}}); }};
const hot=window.claude?.hot; hot?.snapshot?.(()=>running&&snap?{snap}:{});
const start=d=>{ d?.snap?loadFrom(d.snap):title(); };
document.fonts?.load('20px "Tokyo Mincho"').catch(()=>{}).finally(()=>hot?.ready?hot.ready(start):start(hot?.data));
}
