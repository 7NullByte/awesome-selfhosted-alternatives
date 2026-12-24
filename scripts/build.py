import json, pathlib, re

ROOT = pathlib.Path(__file__).parent.parent
ROW = re.compile(r"^\| \d+ \| \[.+?\]\(\S+?\) \| .+ \| .+ \|$")
files, counts = {}, {}
for path in sorted((ROOT / "categories").glob("*.md")):
    lines = path.read_text(encoding="utf-8").splitlines()
    files[path.name] = re.sub(r"^[^A-Za-z]+| \(part \d+\)$", "", lines[0])
    counts[path.name] = sum(1 for line in lines if ROW.match(line))

# the search page reads this list, then fetches the category files
(ROOT / "docs" / "files.js").write_text(
    f"window.FILES={json.dumps(files, ensure_ascii=False, indent=1)};\n", encoding="utf-8")

total = sum(counts.values())
readme = ROOT / "README.md"
text = readme.read_text(encoding="utf-8")
text = re.sub(r"\d+ open and self-hosted", f"{total} open and self-hosted", text)
for name, n in counts.items():
    if f"(categories/{name})" not in text:
        print(f"warning: {name} is missing from README.md")
    text = re.sub(rf"(\(categories/{re.escape(name)}\) \| )\d+", rf"\g<1>{n}", text)
readme.write_text(text, encoding="utf-8")
print(total, "entries")
