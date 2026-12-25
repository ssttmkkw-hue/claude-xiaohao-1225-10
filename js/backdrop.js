// 仮の背景・小物。assets/bg/<id>.webp などが manifest にあれば、そちらが使われる。
{
const B = window.Backdrop = {};
const rnd = seed => () => (seed = (seed*16807)%2147483647)/2147483647;
const hash = s => [...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%2147483646,7)+1;
const grad = (c,x0,y0,x1,y1,st) => { const g=c.createLinearGradient(x0,y0,x1,y1); st.forEach(([p,k])=>g.addColorStop(p,k)); return g; };

// 空・ビル・灯り
function street(c,w,h,r,o){
  c.fillStyle=grad(c,0,0,0,h,o.sky.map((k,i)=>[i/(o.sky.length-1),k])); c.fillRect(0,0,w,h);
  const hz=h*(o.horizon||.72);
  for(let L=0;L<3;L++){
    let x=-w*.05; const k=o.b[L];
    while(x<w*1.05){
      const bw=w*(.05+r()*.09)*(1+L*.35), edge=Math.abs((x+bw/2)/w-.5)*2, bh=h*(.16+r()*.2+edge*(.12+L*.2))*(1-L*.02);
      c.fillStyle=k; c.fillRect(x,hz-bh,bw,bh+h*.1);
      if(o.win>0){ const s=h*(.010+L*.005); for(let yy=hz-bh+s*2;yy<hz-s*2;yy+=s*2.4) for(let xx=x+s;xx<x+bw-s*1.6;xx+=s*2.2) if(r()<o.win){ c.globalAlpha=.25+r()*.6; c.fillStyle=o.wc[(r()*o.wc.length)|0]; c.fillRect(xx,yy,s*1.1,s*1.2); c.globalAlpha=1; } }
      if(o.neon&&L>0&&r()<.55){ const nk=o.neon[(r()*o.neon.length)|0], nw=bw*(.12+r()*.14), nh=bh*(.25+r()*.4), nx=x+r()*(bw-nw), ny=hz-bh+r()*(bh-nh)*.7; c.save(); c.shadowColor=nk; c.shadowBlur=h*.05; c.fillStyle=nk; c.globalAlpha=.75; c.fillRect(nx,ny,nw,nh); c.globalAlpha=.55; c.fillStyle="#fff"; for(let q=0;q<4;q++) c.fillRect(nx+nw*.28,ny+nh*(.1+q*.22),nw*.44,nh*.12); c.restore(); }
      x+=bw*(.9+r()*.25);
    }
  }
  if(o.cocoon){ c.save(); c.translate(w*.7,hz-h*.02); c.fillStyle=o.b[0]; c.beginPath(); c.ellipse(0,-h*.27,w*.032+h*.012,h*.3,0,0,7); c.fill(); c.clip(); c.strokeStyle=o.cocoon; c.lineWidth=h*.0035; for(let i=-9;i<10;i++){ c.beginPath(); c.moveTo(-w*.09,-h*.27+i*h*.045); c.lineTo(w*.09,-h*.27+(i+4)*h*.045); c.moveTo(w*.09,-h*.27+i*h*.045); c.lineTo(-w*.09,-h*.27+(i+4)*h*.045); c.stroke(); } c.restore(); }
  c.fillStyle=grad(c,0,hz,0,h,[[0,o.g[0]],[1,o.g[1]]]); c.fillRect(0,hz,w,h-hz);
  if(o.wet){ c.save(); c.beginPath(); c.rect(0,hz,w,h-hz); c.clip(); c.globalAlpha=o.wet; c.filter=`blur(${h*.012}px)`; c.translate(0,hz*2); c.scale(1,-1); c.drawImage(c.canvas,0,0,c.canvas.width,c.canvas.height,0,0,w,h); c.restore(); }
  if(o.crossing) { c.fillStyle="rgba(235,235,245,.35)"; for(let i=0;i<9;i++){ const x=w*(.1+i*.095); c.beginPath(); c.moveTo(x,h*.8); c.lineTo(x+w*.045,h*.8); c.lineTo(w*.5+(x+w*.05-w*.5)*1.5,h); c.lineTo(w*.5+(x-w*.5)*1.5,h); c.fill(); } }
  bokeh(c,w,h,r,o.bokeh||0,o.neon||o.wc);
}
function bokeh(c,w,h,r,n,ks){ c.save(); c.globalCompositeOperation="screen"; for(let i=0;i<n;i++){ const x=r()*w,y=h*(.35+r()*.55),s=h*(.015+r()*.05); c.globalAlpha=.06+r()*.16; c.fillStyle=ks[(r()*ks.length)|0]; c.beginPath(); c.arc(x,y,s,0,7); c.fill(); } c.restore(); }
function glow(c,x,y,s,k,a=1){ c.save(); c.globalCompositeOperation="screen"; const g=c.createRadialGradient(x,y,0,x,y,s); g.addColorStop(0,k); g.addColorStop(1,"rgba(0,0,0,0)"); c.globalAlpha=a; c.fillStyle=g; c.fillRect(x-s,y-s,s*2,s*2); c.restore(); }
// 室内
function room(c,w,h,r,o){
  const fl=h*.78; c.fillStyle=grad(c,0,0,w,h,[[0,o.wall[0]],[1,o.wall[1]]]); c.fillRect(0,0,w,h);
  if(o.window){ const ww=Math.min(w*.62,h*.95), wh=h*.44, x=(w-ww)*(o.wx??.5), y=h*.12;
    c.save(); c.beginPath(); c.rect(x,y,ww,wh); c.clip(); c.translate(x,y); street(c,ww,wh,r,o.window); c.restore();
    c.strokeStyle=o.frame; c.lineWidth=h*.014; c.strokeRect(x,y,ww,wh); c.lineWidth=h*.009; c.beginPath(); c.moveTo(x+ww/2,y); c.lineTo(x+ww/2,y+wh); c.stroke();
    if(o.curtain){ c.fillStyle=o.curtain; for(const s of [0,1]) for(let i=0;i<5;i++){ c.globalAlpha=.75-i*.05; c.fillRect(s?x+ww-i*h*.022-h*.01:x-h*.03+i*h*.022,y-h*.02,h*.019,wh+h*.06); } c.globalAlpha=1; }
    glow(c,x+ww/2,y+wh/2,h*.9,o.spill||"rgba(120,140,190,.25)"); }
  c.fillStyle=grad(c,0,fl,0,h,[[0,o.floor[0]],[1,o.floor[1]]]); c.fillRect(0,fl,w,h-fl);
  (o.extra||(()=>{}))(c,w,h,r,fl);
  (o.lamps||[]).forEach(([x,y,s,k])=>glow(c,x*w,y*h,s*h,k));
}
const NIGHT={sky:["#0b0e1c","#1c2140","#4a3a5c"],b:["#171b30","#11142a","#0b0d1b"],g:["#15182a","#07080f"],wc:["#ffd9a0","#cfe0ff","#ffb7c4"],win:.4};
const NEON=["#ff4d7d","#59c7e8","#f0b64a","#b48be0"];
const DAY={sky:["#8fb4cf","#cfdde2","#efe6d6"],b:["#a9b8c4","#8b9aa9","#6d7a8a"],g:["#b8b6b0","#8d8b88"],wc:["#dfe9f0","#73879a"],win:.55};
const shelf=(ks)=>(c,w,h,r,fl)=>{ for(let k=0;k<4;k++){ const y=h*(.2+k*.145); for(let x=0;x<w;){ const bw=h*(.03+r()*.04); c.fillStyle=ks[(r()*ks.length)|0]; c.globalAlpha=.75; const bh=h*(.06+r()*.045); c.fillRect(x,y+h*.11-bh,bw*.9,bh); x+=bw; } c.globalAlpha=1; c.fillStyle="rgba(240,245,250,.8)"; c.fillRect(0,y+h*.11,w,h*.012); } };
const tables=(k,top)=>(c,w,h,r,fl)=>{ c.fillStyle=k; c.fillRect(0,h*.7,w,h*.3); c.fillStyle=top; c.fillRect(0,h*.68,w,h*.03); for(let i=0;i<9;i++){ const x=w*(.04+i*.115); c.fillStyle=["#8c2f39","#d8c9a8","#476a6f","#c58b45"][(r()*4)|0]; c.fillRect(x,h*.5,h*.035,h*.18); c.fillRect(x+h*.011,h*.46,h*.013,h*.05); } };
const corridor=(o)=>(c,w,h)=>{ const vx=w*.5,vy=h*.42; c.fillStyle=o.wall; c.fillRect(0,0,w,h); const q=(pts,k)=>{c.fillStyle=k;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.fill()};
  const dw=h*.13,dh=h*.17; q([[0,h],[w,h],[vx+dw,vy+dh],[vx-dw,vy+dh]],o.floor); q([[0,0],[w,0],[vx+dw,vy-dh],[vx-dw,vy-dh]],o.ceil); q([[0,0],[vx-dw,vy-dh],[vx-dw,vy+dh],[0,h]],o.side); q([[vx-dw,vy-dh],[vx+dw,vy-dh],[vx+dw,vy+dh],[vx-dw,vy+dh]],o.end);
  for(let i=0;i<6;i++){ const t=Math.pow(.62,i), y=vy-dh-(vy-dh)*t*.86, s=w*.12*t+h*.012; if(i%2===0){ c.fillStyle=o.light; c.fillRect(vx-s,y-h*.012*t,s*2,h*.026*t+1); glow(c,vx,y,h*.45*t+h*.05,o.glow);} }
  if(o.lockers) for(const s of [0,1]) for(let i=0;i<7;i++){ const a=Math.pow(.7,i),b=Math.pow(.7,i+1); const X=t=>s?vx+dw+(w-vx-dw)*t:(vx-dw)*(1-t); const Yt=t=>vy-dh*.7-(vy-dh*.7-h*.02)*t, Yb=t=>vy+dh+(h-vy-dh)*t; for(let k=0;k<4;k++){ const f=(t,j)=>Yt(t)+(Yb(t)-Yt(t))*j/4; q([[X(a),f(a,k)+3],[X(b),f(b,k)+2],[X(b),f(b,k+1)-2],[X(a),f(a,k+1)-3]],["#5d6f86","#54657b","#66788f"][(i+k)%3]); } } };
const cherry=(k)=>(c,w,h,r)=>{ c.save(); for(let i=0;i<240;i++){ const x=r()*w,y=h*(r()*.42),s=h*(.012+r()*.03); c.globalAlpha=.25+r()*.4; c.fillStyle=k[(r()*k.length)|0]; c.beginPath(); c.arc(x,y,s,0,7); c.fill(); } c.restore(); };

const D = {
  black:(c,w,h)=>{ c.fillStyle="#07080c"; c.fillRect(0,0,w,h); },
  classroom:(c,w,h,r)=>room(c,w,h,r,{wall:["#aab3b8","#8a9399"],floor:["#7d7568","#5d564d"],frame:"#e8eaea",window:{...DAY,sky:["#8d9aa8","#b4bdc4","#c9cdcd"]},wx:.15,extra:(c,w,h)=>{ c.fillStyle="#2f4a42"; c.fillRect(w*.74,h*.16,w*.3,h*.34); c.fillStyle="#6b5a48"; for(let i=0;i<6;i++) c.fillRect(w*(i*.18-.02),h*.74,w*.15,h*.035); }}),
  campus_rain:(c,w,h,r)=>{ street(c,w,h,r,{...DAY,sky:["#6e7b8b","#98a3ac","#b9bcbf"],b:["#8a95a1","#727d8a","#5a6471"],g:["#7e8488","#50565c"],wet:.4,win:.3}); cherry(["#e9c9d2","#d9aebb","#f3dfe4"])(c,w,h,r); },
  campus_autumn:(c,w,h,r)=>{ street(c,w,h,r,{...DAY,win:.4}); cherry(["#c98b3c","#a9552e","#dcb25a"])(c,w,h,r); },
  tabata_rain:(c,w,h,r)=>{ street(c,w,h,r,{...NIGHT,sky:["#10131f","#262c42","#3c4258"],win:.22,wet:.6,crossing:1,bokeh:18,neon:null,wc:["#ffcf8f","#ffe6c0"]}); glow(c,w*.8,h*.58,h*.3,"rgba(255,170,90,.7)"); },
  hospital:(c,w,h,r)=>room(c,w,h,r,{wall:["#dfe6e6","#b9c6c8"],floor:["#a9b5b5","#8b9999"],frame:"#f5f7f7",window:{...DAY},curtain:"#e9efef",wx:.7,spill:"rgba(255,245,225,.35)"}),
  room_evening:(c,w,h,r)=>room(c,w,h,r,{wall:["#4a4d68","#33354c"],floor:["#3b3545","#221f2c"],frame:"#2a2c40",window:{...NIGHT,sky:["#3d4a78","#a77f8f","#f0b98a"],b:["#5a4f6c","#453d58","#2d2940"],win:.25},curtain:"#5d5f80",spill:"rgba(255,170,120,.28)"}),
  room_night:(c,w,h,r)=>room(c,w,h,r,{wall:["#23263a","#161828"],floor:["#1d1b2a","#0d0c14"],frame:"#0f1120",window:{...NIGHT,win:.35},curtain:"#343752",lamps:[[.12,.62,.5,"rgba(255,190,110,.5)"]]}),
  room_morning:(c,w,h,r)=>room(c,w,h,r,{wall:["#c3c7cf","#9aa1b0"],floor:["#a08e7c","#77685b"],frame:"#eef0f2",window:{...DAY,sky:["#a9c4dc","#e8dfd0","#f7e6c8"]},curtain:"#dfe3ea",spill:"rgba(255,235,200,.4)"}),
  shinjuku_dusk:(c,w,h,r)=>street(c,w,h,r,{...NIGHT,sky:["#28304f","#7a5876","#e09a78"],b:["#4a4362","#332f4c","#1e1c31"],neon:NEON,bokeh:26,cocoon:"rgba(240,220,230,.35)"}),
  shinjuku_rain:(c,w,h,r)=>street(c,w,h,r,{...NIGHT,sky:["#2a3040","#4b5262","#6a6f7c"],b:["#3e4555","#2c3240","#1b1f2a"],neon:NEON,wet:.75,bokeh:30}),
  plaza_dusk:(c,w,h,r)=>street(c,w,h,r,{...NIGHT,sky:["#20284a","#59476f","#c47f7a"],horizon:.66,neon:NEON,bokeh:34,win:.5,cocoon:"rgba(240,220,230,.3)"}),
  plaza_day:(c,w,h,r)=>street(c,w,h,r,{...DAY,horizon:.66,cocoon:"rgba(255,255,255,.6)"}),
  plaza_night:(c,w,h,r)=>street(c,w,h,r,{...NIGHT,horizon:.66,neon:NEON,bokeh:44,win:.6}),
  vending:(c,w,h,r)=>{ street(c,w,h,r,{...DAY,sky:["#9fb6c6","#d9d9d0","#f0dfc4"],horizon:.74}); const x=w*.5-h*.55; for(const s of [0,1]){ const X=x+s*h*.36; c.fillStyle=s?"#b23a3f":"#e9ecee"; c.fillRect(X,h*.2,h*.33,h*.62); c.fillStyle="#17202a"; c.fillRect(X+h*.025,h*.24,h*.28,h*.3); for(let i=0;i<15;i++){ c.fillStyle=NEON.concat("#fff","#6fae7a")[(r()*6)|0]; c.fillRect(X+h*(.04+(i%5)*.052),h*(.26+((i/5)|0)*.095),h*.03,h*.065); } } },
  train_night:(c,w,h,r)=>{ room(c,w,h,r,{wall:["#c9cdc9","#9da39f"],floor:["#6f7472","#3f4342"],frame:"#7f8784",window:{...NIGHT,bokeh:30,neon:NEON}}); c.fillStyle="#7bb84a"; c.fillRect(0,h*.6,w,h*.02); c.fillStyle="#3f6a4a"; c.fillRect(0,h*.68,w,h*.14); c.fillStyle="#e9ece8"; for(let i=0;i<8;i++){ const x=w*(i/7.5+.02); c.fillRect(x,0,h*.006,h*.1); c.lineWidth=h*.008; c.strokeStyle="#eef0ec"; c.beginPath(); c.arc(x,h*.13,h*.03,0,7); c.stroke(); } },
  koban_rain:(c,w,h,r)=>{ street(c,w,h,r,{...NIGHT,sky:["#2a3040","#4b5262","#6a6f7c"],b:["#3e4555","#2c3240","#1b1f2a"],neon:NEON,wet:.8}); c.fillStyle="#c9ced2"; c.fillRect(w*.5-h*.5,h*.3,h,h*.48); c.fillStyle="#f6f1df"; c.fillRect(w*.5-h*.36,h*.42,h*.72,h*.36); c.fillStyle="#29344a"; c.fillRect(w*.5-h*.5,h*.27,h,h*.07); glow(c,w*.5,h*.24,h*.26,"rgba(255,60,50,.95)"); c.fillStyle="#ff5a4a"; c.beginPath(); c.arc(w*.5,h*.24,h*.026,0,7); c.fill(); },
  koban_in:(c,w,h,r)=>room(c,w,h,r,{wall:["#cfd4d0","#a5aca8"],floor:["#8b8f8c","#636764"],frame:"#6d7672",window:{...NIGHT,sky:["#3a4152","#5a6272","#777c88"],neon:NEON,wet:.6},wx:.1,extra:(c,w,h)=>{ c.fillStyle="#8f9aa0"; c.fillRect(0,h*.72,w,h*.28); c.fillStyle="#aeb7ba"; c.fillRect(0,h*.7,w,h*.03); c.fillStyle="#f3f1e8"; c.fillRect(w*.76,h*.16,w*.18,h*.3); c.fillStyle="#c4483f"; c.fillRect(w*.76,h*.16,w*.18,h*.045); }}),
  koban_day:(c,w,h,r)=>room(c,w,h,r,{wall:["#e2e2d8","#bfc1b6"],floor:["#a0a29a","#77796f"],frame:"#7d867f",window:{...DAY,sky:["#a9bccb","#ead9c0","#f1c99a"]},wx:.1,spill:"rgba(255,210,150,.35)",extra:(c,w,h)=>{ c.fillStyle="#97a1a4"; c.fillRect(0,h*.72,w,h*.28); c.fillStyle="#b9c1c2"; c.fillRect(0,h*.7,w,h*.03); c.fillStyle="#f7f5ec"; c.fillRect(w*.76,h*.16,w*.18,h*.3); c.fillStyle="#c4483f"; c.fillRect(w*.76,h*.16,w*.18,h*.045); }}),
  lockers:corridor({wall:"#8f979c",floor:"#565b60",ceil:"#a5abad",side:"#8a9398",end:"#3b4248",light:"#f5f8ee",glow:"rgba(230,240,220,.28)",lockers:1}),
  yukiguni_night:(c,w,h,r)=>room(c,w,h,r,{wall:["#5c2f2c","#3a1f22"],floor:["#4b2e22","#2a1a16"],frame:"#7c4b2f",window:{...NIGHT,win:.2},curtain:"#8c2f39",wx:.12,extra:tables("#4e2f22","#7a4c31"),lamps:[[.25,.12,.55,"rgba(255,180,90,.6)"],[.62,.1,.6,"rgba(255,180,90,.6)"],[.92,.14,.45,"rgba(255,170,80,.5)"]]}),
  yukiguni_day:(c,w,h,r)=>room(c,w,h,r,{wall:["#a86a58","#80493f"],floor:["#7c5238","#533423"],frame:"#d9b88a",window:{...DAY},curtain:"#a33a42",wx:.12,extra:tables("#6d4430","#9c6844"),spill:"rgba(255,235,200,.4)"}),
  cafe:(c,w,h,r)=>room(c,w,h,r,{wall:["#4d3a2c","#33261f"],floor:["#3b2a20","#1f1612"],frame:"#6d4e36",window:{...DAY,sky:["#c9d3d3","#ece2cc","#f6e3bd"]},wx:.85,extra:(c,w,h)=>{ c.fillStyle="#6e2b2b"; c.fillRect(0,h*.55,w,h*.25); c.fillStyle="#5a3a26"; c.fillRect(0,h*.76,w,h*.24); },lamps:[[.2,.14,.5,"rgba(255,190,110,.5)"],[.55,.1,.4,"rgba(255,190,110,.4)"]]}),
  park_night:(c,w,h,r)=>{ street(c,w,h,r,{...NIGHT,win:.18,horizon:.74,bokeh:14,neon:["#59c7e8","#f0b64a"]}); c.strokeStyle="#0a0c14"; c.lineWidth=h*.012; for(let x=0;x<w;x+=h*.05){ c.beginPath(); c.moveTo(x,h*.5); c.lineTo(x,h*.85); c.stroke(); } c.fillStyle="#0a0c14"; c.fillRect(0,h*.52,w,h*.014); c.fillRect(0,h*.79,w,h*.014); glow(c,w*.3,h*.18,h*.5,"rgba(210,220,190,.45)"); glow(c,w*.85,h*.22,h*.4,"rgba(210,220,190,.35)"); },
  conbini:(c,w,h,r)=>room(c,w,h,r,{wall:["#eef3f2","#d5dedd"],floor:["#c9d1d0","#a3adad"],extra:shelf(["#d8574e","#e8b04b","#5fa36a","#4d85b8","#f2efe6","#8b5aa0"]),lamps:[[.3,.02,.7,"rgba(255,255,255,.35)"],[.75,.02,.7,"rgba(255,255,255,.35)"]]}),
  office:(c,w,h,r)=>room(c,w,h,r,{wall:["#9aa09c","#777d7a"],floor:["#6f716c","#4b4d49"],extra:(c,w,h,r)=>{ for(let i=0;i<8;i++){ c.fillStyle=["#b48a5c","#a67c50","#c19a6b"][i%3]; const s=h*(.13+r()*.06); c.fillRect(i<4?w*.02+(i%2)*s:w-w*.02-s-(i%2)*s,h*.76-s*(1+((i/2)|0)%2),s*.96,s*.96); } c.fillStyle="#b9bdb8"; c.fillRect(w*.3,h*.62,w*.4,h*.03); c.fillStyle="#8d918c"; c.fillRect(w*.32,h*.65,w*.02,h*.2); c.fillRect(w*.66,h*.65,w*.02,h*.2); c.fillStyle="#20242a"; c.fillRect(w*.88,h*.06,h*.07,h*.045); c.fillStyle="#ff3b30"; c.beginPath(); c.arc(w*.88+h*.055,h*.082,h*.006,0,7); c.fill(); },lamps:[[.5,.02,.7,"rgba(235,245,230,.4)"]]}),
  station_corridor:corridor({wall:"#5f6a70",floor:"#3a4246",ceil:"#4a5357",side:"#566066",end:"#7d8a8c",light:"#eef6ee",glow:"rgba(210,235,220,.3)"}),
  station_dawn:corridor({wall:"#a59c9a",floor:"#75706f",ceil:"#8f8988",side:"#98908e",end:"#f7dcb8",light:"#e6e3da",glow:"rgba(255,220,180,.25)"})
};
B.ids = Object.keys(D);
const imgs={};
const load = src => imgs[src] ||= new Promise((ok,ng)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ng; i.src=src; });
B.load = load;
B.paint = async (cv,id) => {
  const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,s=Math.min(devicePixelRatio||1,1.5);
  cv.width=w*s; cv.height=h*s; const c=cv.getContext("2d");
  const f=window.ASSETS?.bg?.[id];
  if(f){ try{ const i=await load("assets/bg/"+f); const k=Math.max(cv.width/i.width,cv.height/i.height); c.drawImage(i,(cv.width-i.width*k)/2,(cv.height-i.height*k)/2,i.width*k,i.height*k); return; }catch{} }
  const o=document.createElement("canvas"); o.width=cv.width; o.height=cv.height; const oc=o.getContext("2d");
  (D[id]||D.black)(oc,o.width,o.height,rnd(hash(id)));
  if("filter" in c) c.filter=`blur(${h*s*.0045}px)`; // 仮絵なので輪郭を少しぼかす
  c.drawImage(o,-4,-4,cv.width+8,cv.height+8); c.filter="none";
};

// ライラックの花飾り
B.flower = (n,cls="") => { let p=""; for(let i=0;i<n;i++) p+=`<g transform="rotate(${360/n*i})"><path d="M0-6C-${n>4?15:19}-14-${n>4?17:22}-42 0-47C${n>4?17:22}-42 ${n>4?15:19}-14 0-6Z" fill="#b48fd6" stroke="#8a63b0" stroke-width="1.6"/><path d="M0-12C-3-24-3-32 0-40" stroke="#d9c3ee" stroke-width="1.4" fill="none"/></g>`;
  return `<svg class="flower ${cls}" viewBox="-60 -92 120 210" role="img" aria-label="花びらが${n}枚の紫の花飾り"><path d="M0-48V-70" stroke="#a98a52" stroke-width="3"/><circle cy="-78" r="8" fill="none" stroke="#a98a52" stroke-width="3.4"/><path d="M-5 30L-16 104L-9 98L-3 106L2 34ZM5 30L4 108L10 100L17 104L10 32Z" fill="#a681c9"/>${p}<circle r="7.5" fill="#d9b36a"/><circle cx="-2" cy="-2" r="2.4" fill="#fbeec6"/></svg>`; };
B.cat = () => `<svg viewBox="0 0 300 460"><defs><linearGradient id="cf" x1="0" x2="1"><stop offset="0" stop-color="#1c1d29"/><stop offset=".55" stop-color="#101119"/><stop offset="1" stop-color="#2a2c3e"/></linearGradient></defs>
<path d="M214 408C268 420 290 372 268 330C262 318 250 324 254 336C264 366 246 384 208 372Z" fill="#14151f"/>
<path d="M150 150C98 160 84 232 78 300C72 352 66 420 92 432C120 442 182 442 210 432C236 420 230 352 222 300C214 232 202 160 150 150Z" fill="url(#cf)"/>
<path d="M118 300C112 350 112 400 116 432M182 300C188 350 188 400 184 432M150 330V430" stroke="#2f3145" stroke-width="2" fill="none"/>
<path d="M92 112L86 24C86 16 94 14 100 20L132 60C143 56 157 56 168 60L200 20C206 14 214 16 214 24L208 112C210 156 184 180 150 180C116 180 90 156 92 112Z" fill="url(#cf)"/>
<path d="M98 40L104 84L122 66ZM202 40L196 84L178 66Z" fill="#3a3040"/>
<path d="M106 112C114 98 132 98 139 114C130 124 114 124 106 112Z" fill="#e2a93b"/><path d="M194 112C186 98 168 98 161 114C170 124 186 124 194 112Z" fill="#e2a93b"/>
<ellipse cx="123" cy="111" rx="3.6" ry="9" fill="#0a0a0f"/><ellipse cx="177" cy="111" rx="3.6" ry="9" fill="#0a0a0f"/>
<path d="M170 84C196 82 212 106 200 132C204 108 192 92 170 84Z" fill="#f1eee6"/>
<path d="M145 138L155 138L150 144Z" fill="#5a4650"/><path d="M150 144V150M150 150C146 156 140 156 137 153M150 150C154 156 160 156 163 153" stroke="#3d3a4c" stroke-width="2" fill="none"/>
<path d="M112 170C134 188 166 188 188 170" stroke="#3a2f55" stroke-width="7" fill="none"/><circle cx="150" cy="196" r="12" fill="#b9914a"/><path d="M153 188A9 9 0 1 0 153 204A7 7 0 0 1 153 188Z" fill="#6d5126"/></svg>`;
// こはね: 顔の描かれない影（正式絵が入るまでの仮。方針は docs/04 を参照）
B.kohane = () => `<svg viewBox="0 0 560 1040"><defs><linearGradient id="kg" x1="0" x2="1" y1="0" y2=".35"><stop offset="0" stop-color="#25223a"/><stop offset=".65" stop-color="#1a192a"/><stop offset="1" stop-color="#54446f"/></linearGradient></defs>
<g fill="url(#kg)"><path d="M280 58C340 50 384 88 388 150C410 200 420 262 408 330C404 352 392 346 390 326C386 300 380 284 372 274C362 298 344 316 322 326L324 352C376 366 410 384 424 420C446 486 456 600 450 690C446 706 428 704 424 690L402 560L414 1040L150 1040L160 560L150 640C140 662 116 660 112 636C112 560 116 470 134 424C148 386 188 368 240 352L242 328C222 318 206 300 196 278C186 296 182 330 172 350C164 362 156 352 156 334C150 268 158 204 176 152C182 94 226 60 280 58Z"/>
<path d="M112 636C150 540 204 420 246 326C252 306 270 296 286 304C302 312 300 332 290 346C258 440 206 560 152 650Z"/>
<path d="M190 330C150 420 140 470 152 520C164 500 170 470 196 420ZM380 320C420 400 432 470 420 530C408 506 398 470 372 410Z"/></g>
<path d="M388 150C410 200 420 262 408 330M424 420C446 486 456 600 450 690" stroke="#a08bc8" stroke-width="4" fill="none" opacity=".65"/>
<g transform="translate(150 700) scale(.7)">${B.flower(5).replace(/^<svg[^>]*>|<\/svg>$/g,"")}</g></svg>`;
}
