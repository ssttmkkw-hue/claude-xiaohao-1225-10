"""台本に使う文字＋常用の第一水準だけを残した woff2 を作る。
使い方: python3 tools/fonts.py <ShipporiMincho-Medium.ttf> <KleeOne-Regular.ttf>
（どちらも https://github.com/google/fonts の ofl/ にある。SIL OFL 1.1）"""
import sys, glob, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
chars = set("".join(open(f, encoding="utf-8").read() for p in ("scenario/*.js", "js/*.js", "index.html") for f in glob.glob(str(root / p))))
def level1():
    for hi in range(0x30, 0x50):
        for lo in range(0x21, 0x7F):
            try: yield bytes([hi | 0x80, lo | 0x80]).decode("euc_jp")
            except UnicodeDecodeError: pass
full = chars | set(level1()) | {chr(c) for c in [*range(0x20, 0x7F), *range(0x3000, 0x3100), *range(0xFF01, 0xFF5F)]} | set("衤礻―—…‥“”‘’")
for src, out, cs in ((sys.argv[1], "mincho", full), (sys.argv[2], "klee", full)):
    t = root / "assets/fonts" / f"{out}.txt"; t.write_text("".join(sorted(cs)), encoding="utf-8")
    subprocess.run([sys.executable, "-m", "fontTools.subset", src, f"--text-file={t}", "--flavor=woff2", "--layout-features=*", f"--output-file={root/'assets/fonts'/(out+'.woff2')}"], check=True)
    t.unlink()
