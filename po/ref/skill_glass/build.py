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
# what stands on each people's plate besides its crafts: the places inside its seat, its great figures, its waygate, its foothills.
# All of it is read from the game's own files; nothing here is written for the prototype.
import glob
locs = {}
for p in glob.glob(os.path.join(root, "content/packs/*/locations/*.json")):
    try: x = json.load(open(p))
    except Exception: continue
    if isinstance(x, dict): locs[x.get("id") or os.path.basename(p)[:-5]] = x
kids = {}
for l in locs.values():
    if l.get("parentId") and not l.get("id", "").endswith("_gate_yard"): kids.setdefault(l["parentId"], []).append(l.get("name"))
trj = json.load(open(os.path.join(root, "content/packs/core/rules/traditions.json"))); trl = trj["traditions"] if isinstance(trj, dict) and "traditions" in trj else trj
region = {t["traditionId"]: t.get("region") for t in (trl if isinstance(trl, list) else trl.values()) if isinstance(t, dict) and t.get("traditionId")}
gates = {}
for l in locs.values():
    if l.get("id", "").endswith("_gate_yard"): gates[l.get("regionId")] = {"name": l["name"], "at": (locs.get(l.get("parentId")) or {}).get("name") or "", "parent": l.get("parentId")}
hub = gates.get("the_center", {}).get("name")
epics = json.load(open(os.path.join(root, "content/packs/valley/tradition_epics.json")))["epics"]
tname = {t["id"]: t["name"] for t in d["traditions"]}
pretty = {"god_named": "the God-named (no town is written for it)", "bargainers": "the Bargainers (no town is written for it)"}
first = lambda s: re.split(r"(?<=[.!?])\s", re.sub(r"\s+", " ", s or "").replace("**", ""))[0][:230]
for t in d["traditions"]:
    g = gates.get(region.get(t["id"]))
    foots = sorted([f for f in d["foothills"] if t["id"] in f["parents"]], key=lambda f: -f["parents"][t["id"]])[:2]
    out["traditions"].append({k: t.get(k) for k in ("id", "name", "craft", "domain", "bearing", "layer", "motif", "expresses", "aesthetic", "seat", "opposite")} | {
        "brief": brief.get(t["id"], ""),
        "kids": kids.get(t.get("seatId"), []),
        "greats": [{"n": e["name"], "sig": first(e.get("signature")), "role": e.get("role") or ""} for e in epics if e.get("tradition") == t["id"]],
        "gate": ({"name": g["name"], "at": g["at"], "atSeat": g["parent"] == t.get("seatId")} if g else None),
        "foots": [{"id": f["id"], "name": f.get("name") or pretty.get(f["id"], f["id"]), "say": first((locs.get(f.get("place")) or {}).get("descriptionSeed")), "with": [tname[o].replace("The ", "the ", 1) for o in f["parents"] if o != t["id"] and o in tname]} for f in foots]})
out["hub"] = hub
# every written person: the 66 great figures and the 155 people in the valley's npc files, each on their own people's plate
RANK = {"riffraff": 0, "notable": 0, "regional": 0, "leader": 0, "heroic": 1, "epic": 2, "legendary": 3, "mythic": 4}
clean = lambda s2: re.sub(r"\s+", " ", str(s2 or "")).replace("**", "").strip()
pname = {e["id"]: e["name"] for e in epics}
npcs = []
for p2 in sorted(glob.glob(os.path.join(root, "content/packs/valley/npcs/*.json"))):
    try: x = json.load(open(p2))
    except Exception: continue
    if isinstance(x, dict): x.setdefault("id", os.path.basename(p2)[:-5]); npcs.append(x); pname[x["id"]] = x.get("name")
tids = {t["id"] for t in d["traditions"]}; folk = {}
def person(x, trad, great):
    tier = x.get("tier") or "notable"
    return {"id": x["id"], "n": x.get("name"), "tier": tier, "k": RANK.get(tier, 0), "al": x.get("alignment") or "", "role": clean(x.get("role"))[:140], "kind": clean(x.get("people")),
            "w": clean(x.get("signature") or x.get("placing") or ""), "wants": clean(x.get("wants"))[:260], "home": (locs.get(x.get("homeLocation")) or {}).get("name") or "",
            "rv": [pname[r] for r in (x.get("rivals") or []) if r in pname], "g": 1 if great else 0, "arc": x.get("wantArcId") or (x.get("arcAffinity") or {}).get("arcId") or ""}
for e in epics: folk.setdefault(e.get("tradition") if e.get("tradition") in tids else "crossing", []).append(person(e, e.get("tradition"), True))
greatNames = {e["name"] for e in epics}
for x in npcs:
    if not x.get("name") or x["name"] in greatNames: continue   # a great figure with an npc file of the same name is one person
    tr2 = (x.get("domains") or {}).get("primary"); folk.setdefault(tr2 if tr2 in tids else "crossing", []).append(person(x, tr2, False))
for t in out["traditions"]: t["folk"] = sorted(folk.get(t["id"], []), key=lambda q: (q["k"], q["n"] or ""))
out["crossing"] = {"hub": hub, "folk": sorted(folk.get("crossing", []), key=lambda q: (q["k"], q["n"] or "")),
    "foothills": [{"name": f.get("name") or pretty.get(f["id"], f["id"]), "say": first((locs.get(f.get("place")) or {}).get("descriptionSeed")), "parents": [o for o in f["parents"] if o in tname]} for f in d["foothills"]],
    "say": first((locs.get("the_crossing") or {}).get("descriptionSeed"))}
# the world's arcs, and which peoples the game ties each to (a people's stake, and its great figures' leanings)
fm = json.load(open(os.path.join(root, "content/packs/core/world/field_model.json"))); mot = json.load(open(os.path.join(root, "content/packs/valley/tradition_motivations.json")))["traditions"]
out["arcs"] = []
for a in fm["arcs"]:
    wts = {}; who = []
    for e in epics:
        for af in (e.get("arcAffinities") or ([e["arcAffinity"]] if e.get("arcAffinity") else [])):
            if af.get("arcId") == a["id"] and e.get("tradition") in tids: wts[e["tradition"]] = wts.get(e["tradition"], 0) + af.get("weight", 1)
        if e.get("wantArcId") == a["id"]: who.append(e["name"])
    stakes = {k: clean(v.get("stake")) for k, v in mot.items() if isinstance(v, dict) and v.get("stakeArc") == a["id"] and k in tids}
    for k in stakes: wts[k] = wts.get(k, 0) + 4
    out["arcs"].append({"id": a["id"], "n": a["name"], "scale": a.get("scale"), "stage": a.get("stage"), "stages": a.get("stages"), "links": sorted(wts.items(), key=lambda q: -q[1])[:6], "stakes": stakes, "who": who[:8]})
for c in d["crafts"]:
    p = re.sub(r"\s+", " ", c.get("plainly") or "")
    out["crafts"].append({"id": c["id"], "n": c["name"], "t": c["tier"], "tr": c["tradition"], "f": c["fam"], "at": c.get("learnedAt"), "fn": c.get("fns") or [], "p": p[:220] + ("…" if len(p) > 220 else "")})
# each craft's own full words, for the card's "all of it"
full = {}
for p2 in glob.glob(os.path.join(root, "content/packs/*/abilities/*.json")):
    try: x = json.load(open(p2))
    except Exception: continue
    for a in (x if isinstance(x, list) else x.get("abilities", [])):
        if isinstance(a, dict) and a.get("id"): full[a["id"]] = a
for c in out["crafts"]:
    a = full.get(c["id"]) or {}
    c["d"] = clean(a.get("description")); c["pl"] = clean(a.get("plainly")); c["e"] = a.get("energyCost"); c["lv"] = a.get("levelReq"); c["nf"] = clean(a.get("notFor"))[:400]
    c["rk"] = [[clean(r.get("name")), clean(r.get("grants")), clean(r.get("cannot")), r.get("functions") or []] for r in (a.get("tree") or []) if isinstance(r, dict)]
# Vell's own crafts, read from her save, for the "her road" lens
try:
    v = json.load(open(os.path.join(root, "characters/player-8q2q06/char-mxkh6igz.json"))); ch = v.get("character") or v
    out["mine"] = {"name": ch.get("name", "Vell"), "ids": [a["abilityId"] for a in ch.get("abilities", [])]}
except Exception: out["mine"] = {"name": "Vell", "ids": []}
# the game's own pictures of these peoples' places, as they were stored in players' saves (see real/README.md)
import base64
out["real"] = {os.path.basename(p)[:-4]: "data:image/jpeg;base64," + base64.b64encode(open(p, "rb").read()).decode() for p in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "real", "*.jpg")))}
tpl = open(os.path.join(os.path.dirname(__file__), "template.html")).read()
html = tpl.replace("/*DATA*/", json.dumps(out, ensure_ascii=False, separators=(",", ":")))
open(os.path.join(root, "po/ref/skill_glass_prototype.html"), "w").write(html)
print("wrote po/ref/skill_glass_prototype.html", len(html), "bytes;", len(out["crafts"]), "crafts,", len(out["traditions"]), "peoples")
