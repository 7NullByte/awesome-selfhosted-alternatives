import json, pathlib, re

ROOT = pathlib.Path(__file__).parent.parent
ROW = re.compile(r"^\| \d+ \| \[(.+?)\]\((\S+?)\) \| (.+) \| (.+) \|$")
cats, rows, counts = [], [], {}
for path in sorted((ROOT / "categories").glob("*.md")):
    text = path.read_text(encoding="utf-8")
    cats.append(text.splitlines()[0].lstrip("# "))
    found = [m.groups() for m in map(ROW.match, text.splitlines()) if m]
    counts[path.name] = len(found)
    rows += [[*f, len(cats) - 1] for f in found]
data = json.dumps({"cats": cats, "rows": rows}, ensure_ascii=False, separators=(",", ":"))
(ROOT / "docs" / "data.js").write_text(f"window.DATA={data};\n", encoding="utf-8")

readme = ROOT / "README.md"
text = readme.read_text(encoding="utf-8")
text = re.sub(r"\d+ open and self-hosted", f"{len(rows)} open and self-hosted", text)
for name, n in counts.items():
    text = re.sub(rf"(\(categories/{re.escape(name)}\) \| )\d+", rf"\g<1>{n}", text)
readme.write_text(text, encoding="utf-8")
print(len(rows), "entries")
