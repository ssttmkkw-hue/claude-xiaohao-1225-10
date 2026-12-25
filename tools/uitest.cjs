// セーブ・ロード・つづきから・オート・スキップ・履歴・キー操作の確認。 node tools/uitest.cjs
const { chromium } = require("playwright"); const path = require("path"); const assert = require("assert");
const url = "file://" + path.join(__dirname, "..", "index.html");
(async () => {
  const br = await chromium.launch(); const cx = await br.newContext({ viewport:{width:1280,height:720} }); const p = await cx.newPage(); const errs=[];
  p.on("pageerror", e=>errs.push(e.message)); const W=ms=>p.waitForTimeout(ms);
  const text=()=>p.evaluate(()=>document.querySelector("#text").textContent), pc=()=>p.evaluate(()=>TB.st.pc);
  const ok=(n,v)=>{ assert(v,n); console.log("ok  "+n); };
  const say=async()=>{ for(let i=0;i<40;i++){ if(await p.evaluate(()=>!document.querySelector("#box").hidden&&document.querySelector("#box").classList.contains("done"))) return; await p.keyboard.press("Enter"); await W(120); } throw Error("本文が出ない"); };
  await p.goto(url); await p.waitForSelector("#title");
  ok("初回は「つづきから」が押せない", await p.isDisabled("[data-t=cont]"));
  await p.evaluate(()=>{TB.jump("02")}); await say();
  for(let i=0;i<5;i++){ await p.keyboard.press("Enter"); await W(80); await say(); }
  const t1=await text(), c1=await p.evaluate(()=>JSON.stringify([TB.st.bg,TB.st.chars,TB.st.flags]));
  await p.keyboard.press("q"); await p.click('[data-slot="3"]'); await p.keyboard.press("Escape");
  for(let i=0;i<8;i++){ await p.keyboard.press("Enter"); await W(80); }
  await say(); const t2=await text(); ok("先へ進んだ", t1!==t2);
  await p.keyboard.press("l"); await p.click('[data-slot="3"]'); await say();
  ok("ロードで同じ文にもどる", (await text())===t1);
  ok("背景・立ち絵・選択もどる", (await p.evaluate(()=>JSON.stringify([TB.st.bg,TB.st.chars,TB.st.flags])))===c1);
  await p.reload(); await p.waitForSelector("#title"); await p.click("[data-t=cont]"); await say();
  ok("閉じて「つづきから」で同じ文", (await text())===t1);
  await p.evaluate(()=>{TB.cfg.text=100;TB.cfg.wait=400}); const a0=await pc(); await p.keyboard.press("a"); await W(9000); ok("オートで進む", (await pc())>a0+1);
  await p.keyboard.press("a"); const a1=await pc(); await W(4500); ok("オートを切ると止まる", (await pc())-a1<=1);
  await p.keyboard.press("ArrowUp"); ok("履歴が開く", await p.locator("#panel .log p").count()>3); await p.keyboard.press("Escape");
  await p.evaluate(()=>TB.jump("05")); await say(); const u=await pc(); await p.keyboard.press("s"); await W(1200); ok("未読ではスキップが止まる", (await pc())-u<=3);
  await p.evaluate(()=>{TB.cfg.unread=true}); await p.keyboard.press("s"); await W(2500); ok("設定で未読もスキップ", (await pc())-u>10);
  await p.keyboard.press("s"); await p.keyboard.press("h"); ok("文字を消せる", await p.evaluate(()=>document.querySelector("#game").classList.contains("hideui"))); await p.keyboard.press("h");
  ok("エラーなし "+errs.join(), !errs.length); await br.close();
})().catch(e=>{ console.error("NG "+e.message); process.exit(1); });
