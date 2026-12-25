// 素材を assets/ に入れたら: node tools/manifest.mjs
// assets/{char,bg,cg} を走査して assets/manifest.js を書き直す。
import { readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
const out = {};
for (const kind of ["char", "bg", "cg"]) {
  out[kind] = {};
  if (!existsSync(join(root, kind))) continue;
  for (const f of readdirSync(join(root, kind)).sort()) {
    const m = f.match(/^(.+)\.(webp|png|jpg)$/);
    if (m) out[kind][m[1]] = f;
  }
}
writeFileSync(join(root, "manifest.js"), "// tools/manifest.mjs が生成\nwindow.ASSETS=" + JSON.stringify(out, null, 1) + ";\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${Object.keys(v).length}`).join("  "));
