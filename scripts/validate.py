import pathlib, re, sys

ROW = re.compile(r"^\| (\d+) \| \[(.+?)\]\((https://\S+?)\) \| .+ \| .+ \|$")
errors = []
for f in pathlib.Path(__file__).parent.parent.rglob("*.md"):
    if re.search(r"^(<<<<<<<|>>>>>>>) ", f.read_text(encoding="utf-8"), re.M):
        errors.append(f"{f.name}: merge conflict marker")
for f in pathlib.Path(__file__).parent.parent.rglob("*.md"):
    if re.search(r"^(<<<<<<<|>>>>>>>) ", f.read_text(encoding="utf-8"), re.M):
        errors.append(f"{f.name}: merge conflict marker")
for path in sorted((pathlib.Path(__file__).parent.parent / "categories").glob("*.md")):
    lines = [l for l in path.read_text(encoding="utf-8").splitlines() if re.match(r"\| \d", l)]
    seen = set()
    for i, line in enumerate(lines, 1):
        m = ROW.match(line)
        if not m:
            errors.append(f"{path.name}: bad format: {line}")
            continue
        if int(m[1]) != i:
            errors.append(f"{path.name}: wrong numbering at {m[2]}")
        if m[3].lower() in seen:
            errors.append(f"{path.name}: duplicate {m[3]}")
        seen.add(m[3].lower())
    if len(lines) < 20:
        errors.append(f"{path.name}: only {len(lines)} entries")
    print(f"{path.name}: {len(lines)}")
print("\n".join(errors) or "OK")
sys.exit(1 if errors else 0)
