#!/usr/bin/env python3
"""Pobiera gwiazdki i miesiąc ostatniego pusha do docs/stars.json (wymaga GITHUB_TOKEN)."""
import json, os, re, time, pathlib, urllib.request

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "docs" / "stars.json"
data = json.loads(out.read_text()) if out.exists() else {}
state_file = root / "scripts" / "stars-queue.json"
checked = json.loads(state_file.read_text()) if state_file.exists() else {}

repos = []
files = sorted((root / "categories").glob("*.md"), key=lambda p: p.stem != "dev-essentials")
for f in files:
    for m in re.finditer(r"\]\(https://github\.com/([\w.-]+)/([\w.-]+)", f.read_text(encoding="utf-8")):
        repos.append(f"{m[1]}/{m[2].removesuffix('.git')}".lower())
# wpisy bez pola licencji (stary format) idą na początek
repos = sorted(dict.fromkeys(repos),
               key=lambda r: 0 if r in data and len(data[r]) < 3 else checked.get(r, 0))

token = os.environ["GITHUB_TOKEN"]
for start in range(0, min(len(repos), 90000), 100):
    batch = repos[start:start + 100]
    query = "query{" + " ".join(
        'r%d:repository(owner:%s,name:%s){stargazerCount pushedAt isArchived licenseInfo{spdxId}}' % (i, *map(json.dumps, r.split("/")))
        for i, r in enumerate(batch)) + "}"
    req = urllib.request.Request("https://api.github.com/graphql", json.dumps({"query": query}).encode(),
                                 {"Authorization": f"Bearer {token}"})
    try:
        result = json.load(urllib.request.urlopen(req, timeout=60))["data"]
        assert result
    except Exception as error:
        print("stop:", error)
        break
    for i, repo in enumerate(batch):
        info = result.get(f"r{i}")
        checked[repo] = int(time.time())
        if info:
            license_id = (info["licenseInfo"] or {}).get("spdxId") or ""
            if license_id == "NOASSERTION" or info["isArchived"]:
                license_id = ""
            data[repo] = [info["stargazerCount"], (info["pushedAt"] or "")[:7], license_id]
    time.sleep(1)

out.write_text(json.dumps(data, separators=(",", ":")))
state_file.write_text(json.dumps(checked, separators=(",", ":")))
print(len(data), "repositories with stars")
