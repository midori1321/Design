"""Build assets/book.js from the 결(缺) epub.

usage: python3 -I tools/build_book.py <unzipped OEBPS dir> <out book.js>
Each section becomes a list of plain-text blocks; the page renders them with
textContent, so nothing from the book is ever treated as markup.
"""
import html, json, re, sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
opf = (src / "content.opf").read_text(encoding="utf-8")
nav = (src / "nav.xhtml").read_text(encoding="utf-8")
spine = re.findall(r'<itemref idref="([^"]+)"', opf)
labels = dict(re.findall(r'<a href="([^".]+)\.xhtml">([^<]+)</a>', nav))

def txt(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def kind(i):
    return "pro" if i == "pro" else "epi" if i == "epi" else i.rstrip("0123456789")

sections = []
for sid in spine:
    body = (src / f"{sid}.xhtml").read_text(encoding="utf-8")
    body = re.sub(r".*<body[^>]*>|</body>.*", "", body, flags=re.S)
    body = re.sub(r"<h1>.*?</h1>", "", body, flags=re.S)
    blocks = []
    for m in re.finditer(r'<div class="(\w+)">(.*?)</div>|<(h2|p)(?: class="(\w+)")?>(.*?)</\3>', body, re.S):
        if m.group(1):
            lines = [[c or "", txt(t)] for c, t in re.findall(r'<p(?: class="(\w+)")?>(.*?)</p>', m.group(2), re.S)]
            blocks.append({"t": m.group(1), "x": lines})
        else:
            t = m.group(4) or m.group(3)
            blocks.append({"t": t, "x": txt(m.group(5))})
    lab = labels[sid]
    head, _, name = lab.partition(" · ")
    sections.append({"id": sid, "k": kind(sid), "no": head, "name": name, "b": blocks})

meta = {"title": "결(缺)", "author": "유진성", "s": sections}
out.write_text("window.BOOK=" + json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(len(sections), "sections,", sum(len(s["b"]) for s in sections), "blocks,", out.stat().st_size, "bytes")
