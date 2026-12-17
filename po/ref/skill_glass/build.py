#!/usr/bin/env python3
"""Builds po/ref/skill_glass_prototype.html from the catalogue. Run from the repo root:
     python3 po/ref/skill_glass/build.py
   It reuses the Crossing prototype's extractor for the data, so the two prototypes read the catalogue the same way."""
import json, subprocess, sys, os, re, tempfile
root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
tmp = os.path.join(tempfile.gettempdir(), "skill_glass_data.json")
subprocess.run([sys.executable, os.path.join(root, "po/ref/crossing_skill_map/extract.py"), tmp], check=True, stdout=subprocess.DEVNULL)
d = json.load(open(tmp))
kits = open(os.path.join(root, "po/ref/crossing_skill_map/kits.js")).read()
brief = dict(re.findall(r'^\s*(\w+):\s*\{.*?brief:"([^"]*)"', kits, re.M))
out = {"traditions": [], "crafts": [], "roads": [{"town": r["town"], "bearing": r["bearing"], "ward": r.get("ward")} for r in d["roads"]]}
for t in d["traditions"]:
    out["traditions"].append({k: t.get(k) for k in ("id", "name", "craft", "domain", "bearing", "layer", "motif", "expresses", "aesthetic", "seat", "opposite")} | {"brief": brief.get(t["id"], "")})
for c in d["crafts"]:
    p = re.sub(r"\s+", " ", c.get("plainly") or "")
    out["crafts"].append({"id": c["id"], "n": c["name"], "t": c["tier"], "tr": c["tradition"], "f": c["fam"], "at": c.get("learnedAt"), "fn": c.get("fns") or [], "p": p[:220] + ("…" if len(p) > 220 else "")})
# Vell's own crafts, read from her save, for the "her road" lens
try:
    v = json.load(open(os.path.join(root, "characters/player-8q2q06/char-mxkh6igz.json"))); ch = v.get("character") or v
    out["mine"] = {"name": ch.get("name", "Vell"), "ids": [a["abilityId"] for a in ch.get("abilities", [])]}
except Exception: out["mine"] = {"name": "Vell", "ids": []}
# the game's own pictures of these peoples' places, as they were stored in players' saves (see real/README.md)
import base64, glob
out["real"] = {os.path.basename(p)[:-4]: "data:image/jpeg;base64," + base64.b64encode(open(p, "rb").read()).decode() for p in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "real", "*.jpg")))}
tpl = open(os.path.join(os.path.dirname(__file__), "template.html")).read()
html = tpl.replace("/*DATA*/", json.dumps(out, ensure_ascii=False, separators=(",", ":")))
open(os.path.join(root, "po/ref/skill_glass_prototype.html"), "w").write(html)
print("wrote po/ref/skill_glass_prototype.html", len(html), "bytes;", len(out["crafts"]), "crafts,", len(out["traditions"]), "peoples")
