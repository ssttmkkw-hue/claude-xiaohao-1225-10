"""「裕」「衤」の字形を、最後の点（ころもへんの右の点）と、それ以外に分けて js/glyphs.js に書き出す。
使い方: python3 tools/glyphs.py <ShipporiMincho-Medium.ttf>"""
import sys, json, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
t = TTFont(sys.argv[1]); gs = t.getGlyphSet(); cm = t.getBestCmap()
out = {}
for ch in "裕衤":
    rec = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(rec)
    contours = []
    for op in rec.value:
        if op[0] == "moveTo": contours.append([])
        contours[-1].append(op)
    svg = SVGPathPen(gs, ntos=lambda v: str(round(v))); dot = SVGPathPen(gs, ntos=lambda v: str(round(v)))
    base_pen, dot_pen = (TransformPen(p, (1, 0, 0, -1, 0, 880)) for p in (svg, dot))
    hen = 0 if ch == "裕" else 1
    for i, c in enumerate(contours):
        if i == hen:                       # 節点6〜11が右の点
            p6, p11 = c[6][1][-1], c[11][1][-1]
            dot_pen.moveTo(p6)
            for o, a in c[7:12]: getattr(dot_pen, o)(*a)
            dot_pen.closePath()
            c = c[:7] + [("lineTo", (p11,))] + c[12:]
        for o, a in c: getattr(base_pen, o)(*a)
    out[ch] = {"base": svg.getCommands(), "dot": dot.getCommands()}
p = pathlib.Path(__file__).resolve().parent.parent / "js/glyphs.js"
p.write_text("// tools/glyphs.py が Shippori Mincho (SIL OFL 1.1) から生成\nwindow.GLYPHS=" + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
