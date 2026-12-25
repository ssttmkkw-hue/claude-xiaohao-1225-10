// 全ルート自動通しプレイ。 node tools/playtest.cjs
// 各選択肢・各メモが少なくとも一度は通ること、エラーが出ないこと、本文が箱からあふれないことを見る。
const { chromium } = require("playwright"); const path = require("path");
const url = "file://" + path.join(__dirname, "..", "index.html");
const runs = [ {w:1280,h:720,p:0,b:"pudding"}, {w:390,h:844,p:1,b:"kanken"}, {w:844,h:390,p:2,b:"price"}, {w:768,h:1024,p:0,b:"ashita"} ];
(async () => {
  const br = await chromium.launch(); let bad = 0; const picked = new Set(); let all = 0;
  await Promise.all(runs.map(async r => {
    const p = await (await br.newContext({ viewport:{width:r.w,height:r.h} })).newPage(); const errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type()==="error" && errs.push(m.text()));
    await p.goto(url); await p.waitForSelector("#title");
    const res = await p.evaluate(async r => {
      const real = window.setTimeout; window.setTimeout = (f,ms,...a) => real(f, Math.min(ms||0,1), ...a);   // 待ち時間だけ短縮
      const seen=new Set(); TB.trace=k=>seen.add(k); TB.cfg.text = 100; document.querySelector("[data-t=new]").click();
      const G=document.querySelector("#game"), pick=new Set(), over=[]; let last="", t0=performance.now(), ended=false, started=false, stuck=0, lastPc=-1;
      while (performance.now()-t0 < 50000) {
        await new Promise(q=>real(q,0));
        if (document.querySelector("#title")) { if (started) { ended=true; break; } continue; }
        started = true; const pc=TB.st.pc; if(pc!==lastPc){ lastPc=pc; stuck=performance.now(); }
        const T=document.querySelector("#text"), B=document.querySelector("#box");
        if(!B.hidden && T.textContent!==last){ last=T.textContent; const a=T.getBoundingClientRect(), b=B.getBoundingClientRect(); if(a.bottom>b.bottom+1||b.top<innerHeight*.3||a.right>innerWidth) over.push(last.slice(0,20)+" "+Math.round(b.top)); }
        const full=document.querySelector("#full"), ch=document.querySelector("#choices");
        if (!ch.hidden) { const bs=[...ch.querySelectorAll("button")]; const x=bs[r.p%bs.length]; pick.add(x.textContent); x.click(); continue; }
        if (!full.hidden) { const z=full.querySelector(".puz");
          if (z) { for (const [c,s] of [["pudding","body"],["tooth","body"],["shoes","wear"],["flower","item"],[r.b,"biko"]]) { full.querySelector(`[data-c="${c}"]`).click(); full.querySelector(`[data-s="${s}"]`).click(); } full.querySelector(".go").click(); await new Promise(q=>real(q,20)); continue; }
          const n=[...full.querySelectorAll(".note button")]; if (n.length) { const x=n[r.p%n.length]; pick.add(x.textContent); x.click(); await new Promise(q=>real(q,5)); continue; } }
        G.click();
      }
      return { ended, over, seen:[...seen], pick:[...pick], flags:TB.st.flags, at:TB.ops[TB.st.pc]?.key, total:TB.ops.length, keys:TB.ops.map(o=>o.key), sec:Math.round((performance.now()-t0)/1000) };
    }, r);
    res.seen.forEach(k=>picked.add(k)); all=res.total; global.keys=res.keys; if(!res.ended||errs.length||res.over.length) bad++;
    console.log(`${r.w}x${r.h} 完走:${res.ended} ${res.sec}s at:${res.at} エラー:${errs.length} あふれ:${res.over.length}`, errs.slice(0,3), res.over.slice(0,5));
    await p.close();
  }));
  await br.close(); console.log(`通過した命令 ${picked.size}/${all}`); if(global.keys){ const miss=global.keys.filter(k=>!picked.has(k)); if(miss.length) console.log("未通過", miss.join(" ")); } process.exit(bad?1:0);
})();
