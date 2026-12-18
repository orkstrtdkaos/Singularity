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
# what a pole IS, from the lore: each people's own profile, the Reach its axis makes, and what rides with the pole at its seat
tp = json.load(open(os.path.join(root, "content/packs/valley/lore/tradition_profiles.json")))
prof = {x["id"]: x for x in tp.get("traditions", []) if isinstance(x, dict) and x.get("id")}
side = {x["id"]: x for x in (tp.get("foothills", []) + tp.get("folkCrafts", [])) if isinstance(x, dict) and x.get("id")}
reaches = {x["axis"]: x for x in json.load(open(os.path.join(root, "content/packs/valley/lore/the_twelve_reaches.json"))).get("reaches", [])}
pole2t = {t["pole"]: t["id"] for t in d["traditions"]}; axisOf = {t["id"]: t.get("axis") for t in d["traditions"]}; seatOf = {t["id"]: t.get("seatId") for t in d["traditions"]}
cl = lambda s2: re.sub(r"\s+", " ", str(s2 or "")).replace("**", "").strip()
for t in out["traditions"]:
    pr = prof.get(t["id"]) or {}; dist = pr.get("distribution") or {}; rc = reaches.get(axisOf.get(t["id"])); st = locs.get(seatOf.get(t["id"])) or {}
    t["prof"] = {"one": cl(pr.get("oneLine")), "craft": cl(pr.get("theCraft")), "create": cl(pr.get("atCreation")), "master": cl(pr.get("withMastery")), "trade": cl(pr.get("theTrade")), "who": cl(pr.get("whoPractices")), "across": cl(pr.get("acrossTheAxis")),
                 "modes": [cl(m) for m in (dist.get("modes") or [])], "tail": [cl((dist.get("tail") or {}).get("name")), cl((dist.get("tail") or {}).get("what"))], "cover": pr.get("functionCoverage") or []}
    t["reach"] = ({"name": cl(rc.get("name")), "crisis": cl(rc.get("crisis")), "environs": cl(rc.get("environs"))} if rc else None)
    t["peril"] = st.get("dangerLevel")
    t["rides"] = sorted([[pl, v, pole2t[pl]] for pl, v in (st.get("poleIntensity") or {}).items() if pole2t.get(pl) and pole2t[pl] != t["id"]], key=lambda q: -q[1])
    t["pure"] = max([v for pl, v in (st.get("poleIntensity") or {}).items() if pole2t.get(pl) == t["id"]] or [0])
    for f in t["foots"]:
        sp = side.get(f["id"])
        if sp: f["name"] = cl(sp.get("name")) if "no town" in f["name"] else f["name"]; f["one"] = cl(sp.get("oneLine")); f["trade"] = cl(sp.get("theTrade")); f["say"] = f.get("say") or cl(sp.get("oneLine"))
# the places where more than one pole runs hot ("the jewels" of the pole-intensity model), each put on the plate of every pole that is hot there
AX = [("death","life"),("chaos","order"),("dark","light"),("violence","peace"),("body","mind"),("mechanical","spiritual"),("emotional","logical"),("falsehood","truth"),("demonic","angelic"),("concrete","abstract"),("space","time"),("destruction","creation")]
seatIds = set(seatOf.values()); bear = {t["id"]: t["bearing"] for t in d["traditions"]}
for t in out["traditions"]: t["jewels"] = []
for l in locs.values():
    pi = l.get("poleIntensity"); wp = l.get("worldPos") or {}
    if not isinstance(pi, dict) or l.get("id") in seatIds or l.get("parentId") in seatIds or not wp.get("colatitude"): continue   # a place at the Crossing itself belongs to the Crossing
    hot = sorted([(pl, v) for pl, v in pi.items() if v >= .6 and pole2t.get(pl)], key=lambda q: -q[1]); both = next(((a2, b2) for a2, b2 in AX if pi.get(a2, 0) >= .5 and pi.get(b2, 0) >= .5), None)
    if both: hot = sorted([(pl, v) for pl, v in pi.items() if v >= .5 and pole2t.get(pl)], key=lambda q: -q[1])
    if len(hot) < 2: continue
    # it stands where it IS: on the plate whose bearing is nearest its own, as far out as its own distance from the Crossing, off the walk by its own angle
    diff = lambda tid: ((wp.get("longitude", 0) - bear[tid] + 180) % 360) - 180
    tid = min(bear, key=lambda k2: abs(diff(k2)))
    next(t for t in out["traditions"] if t["id"] == tid)["jewels"].append({"n": l.get("name"), "say": first(l.get("descriptionSeed")), "poles": [[pl, v, pole2t[pl]] for pl, v in hot[:4]], "both": list(both) if both else None, "at": wp["colatitude"] / 90, "lat": diff(tid) * 3.14159265 / 180})
out["fams"] = [[fam, [(vb if isinstance(vb, str) else vb.get("verb")) for vb in (vs if isinstance(vs, list) else vs.get("verbs", []))]] for fam, vs in (json.load(open(os.path.join(root, "content/packs/core/rules/function_vocabulary.json"))).get("families") or {}).items()]
out["valley"] = first(json.load(open(os.path.join(root, "content/packs/valley/lore/the_twelve_reaches.json"))).get("the_valley_placement"))
# every written person: the 66 great figures and the 155 people in the valley's npc files, each on their own people's plate
RANK = {"riffraff": 0, "notable": 0, "regional": 0, "leader": 0, "heroic": 1, "epic": 2, "legendary": 3, "mythic": 4}
clean = lambda s2: re.sub(r"\s+", " ", str(s2 or "")).replace("**", "").strip()
pname = {e["id"]: e["name"] for e in epics}
npcs = []   # single people, the legends pooled in one npc file, and the lore figures. Challenger pools and companions are left out.
for p2 in sorted(glob.glob(os.path.join(root, "content/packs/valley/npcs/*.json"))):
    try: x = json.load(open(p2))
    except Exception: continue
    if not isinstance(x, dict): continue
    if x.get("id") and not isinstance(x.get("challengers"), list) and x.get("kind") != "challenger_pool": npcs.append(x)
    for l in (x.get("legends") or []):
        if isinstance(l, dict) and l.get("id"): npcs.append(l)
for l in (json.load(open(os.path.join(root, "content/packs/valley/lore/legends.json"))).get("figures") or []):
    if isinstance(l, dict) and l.get("id"): npcs.append(l)
seen = {e["id"] for e in epics}; uniq = []
for x in npcs:
    if x["id"] in seen: continue
    seen.add(x["id"]); uniq.append(x); pname[x["id"]] = x.get("name")
npcs = uniq
tids = {t["id"] for t in d["traditions"]}; folk = {}
def person(x, trad, great):
    tier = x.get("tier") or "notable"
    return {"id": x["id"], "n": x.get("name"), "tier": tier, "k": RANK.get(tier, 0), "al": x.get("alignment") or "", "role": clean(x.get("role"))[:140], "kind": clean(x.get("people")),
            "w": clean(x.get("signature") or x.get("placing") or ""), "wants": clean(x.get("wants"))[:260], "home": (locs.get(x.get("homeLocation")) or {}).get("name") or "", "homeId": x.get("homeLocation") or "",
            "rv": [pname[r] for r in (x.get("rivals") or []) if r in pname], "g": 1 if great else 0, "pc": 1 if x.get("people") == "precursor" and tier == "mythic" else 0, "arc": x.get("wantArcId") or (x.get("arcAffinity") or {}).get("arcId") or ""}
for e in epics: folk.setdefault(e.get("tradition") if e.get("tradition") in tids else "crossing", []).append(person(e, e.get("tradition"), True))
greatNames = {e["name"] for e in epics}
for x in npcs:
    if not x.get("name") or x["name"] in greatNames: continue   # a great figure with an npc file of the same name is one person
    tr2 = (x.get("domains") or {}).get("primary") or x.get("tradition"); folk.setdefault(tr2 if tr2 in tids else "crossing", []).append(person(x, tr2, False))
json.dump([e for e in epics] + [x for x in npcs if x.get("name") and x["name"] not in greatNames], open(os.path.join(tempfile.gettempdir(), "skill_glass_people.json"), "w"))
for t in out["traditions"]: t["folk"] = sorted(folk.get(t["id"], []), key=lambda q: (q["k"], q["n"] or ""))
out["crossing"] = {"hub": hub, "folk": sorted(folk.get("crossing", []), key=lambda q: (q["k"], q["n"] or "")),
    "foothills": [{"name": f.get("name") or pretty.get(f["id"], f["id"]), "say": first((locs.get(f.get("place")) or {}).get("descriptionSeed")), "parents": [o for o in f["parents"] if o in tname]} for f in d["foothills"]],
    "say": first((locs.get("the_crossing") or {}).get("descriptionSeed"))}
# the world's arcs, and which peoples the game ties each to (a people's stake, and its great figures' leanings)
mot = json.load(open(os.path.join(root, "content/packs/valley/tradition_motivations.json")))["traditions"]
garcs = json.load(open(os.path.join(root, "content/packs/valley/lore/greater_arcs.json")))["arcs"]
byid = {e["id"]: e for e in epics}; byid.update({x["id"]: x for x in npcs})
reg2t = {v: k for k, v in region.items() if v}
out["arcs"] = []
for a in garcs:
    wts = {}; who = []
    for e in epics:
        for af in (e.get("arcAffinities") or ([e["arcAffinity"]] if e.get("arcAffinity") else [])):
            if af.get("arcId") == a["id"] and e.get("tradition") in tids: wts[e["tradition"]] = wts.get(e["tradition"], 0) + af.get("weight", 1)
        if e.get("wantArcId") == a["id"]: who.append(e["name"])
    push = {}
    for e in epics:
        for af in (e.get("arcAffinities") or ([e["arcAffinity"]] if e.get("arcAffinity") else [])):
            if af.get("arcId") == a["id"] and e.get("tradition") in tids: push[e["tradition"]] = push.get(e["tradition"], 0) + af.get("dir", 1) * af.get("weight", 1)
    stakes = {k: clean(v.get("stake")) for k, v in mot.items() if isinstance(v, dict) and v.get("stakeArc") == a["id"] and k in tids}
    for k in stakes: wts[k] = wts.get(k, 0) + 4
    for pl in (a.get("places") or []):
        tr3 = reg2t.get((locs.get(pl) or {}).get("regionId"))
        if tr3 in tids: wts[tr3] = wts.get(tr3, 0) + 2
    hinge = []
    for h in (a.get("hingeNpcs") or []):
        x = byid.get(h)
        if not x: continue
        hinge.append(x.get("name")); tr3 = x.get("tradition") or (x.get("domains") or {}).get("primary")
        if tr3 in tids: wts[tr3] = wts.get(tr3, 0) + 2
    out["arcs"].append({"id": a["id"], "n": a["name"], "scale": a.get("scale"), "stage": a.get("currentStage") or 1, "stages": [[clean(st.get("name")), clean(st.get("publicFace"))] for st in a.get("stages", []) if isinstance(st, dict)],
        "say": first(a.get("tendency")), "pace": clean(a.get("pressure")), "where": a.get("crossesRegions") or [], "links": sorted(wts.items(), key=lambda q: -q[1])[:6], "stakes": stakes, "who": who[:8], "hinge": hinge, "push": push})
# the acts a craft can have, and which of the eight families each belongs to (the little stage plays a family)
fv = json.load(open(os.path.join(root, "content/packs/core/rules/function_vocabulary.json"))); out["fam"] = {}
for fam, vs in (fv.get("families") or {}).items():
    for vb in (vs if isinstance(vs, list) else vs.get("verbs", [])): out["fam"][vb if isinstance(vb, str) else vb.get("verb")] = fam
# the Crossing's own places, and the council that sits there
cp = [{"id": l["id"], "n": l["name"], "say": first(l.get("descriptionSeed"))} for l in locs.values() if l.get("parentId") == "the_crossing" or (l.get("parentId") and (locs.get(l["parentId"]) or {}).get("parentId") == "the_crossing")]
pw = json.load(open(os.path.join(root, "content/packs/valley/powers.json"))); pw = pw.get("powers") if isinstance(pw, dict) else pw
cm = next((x for x in pw if x.get("id") == "power_council_of_mavens"), None)
if cm: cp.append({"id": "council", "n": cm["name"], "say": first(cm.get("plainly"))})
out["crossing"]["places"] = cp
for f2, src in zip(out["crossing"]["foothills"], d["foothills"]):
    sp = side.get(src["id"])
    if sp and "no town" in f2["name"]: f2["name"] = cl(sp.get("name")); f2["say"] = f2.get("say") or cl(sp.get("oneLine"))
cids = {x2["id"] for x2 in cp} | {"the_crossing"}
out["crossing"]["residents"] = [[x["id"], x.get("homeLocation")] for x in (list(epics) + npcs) if x.get("homeLocation") in cids and x.get("name")]   # everyone written whose home is in the Crossing, whatever their people
# what stands past the end of every plate is a mystery; the prototype is given nothing about any of them (it used to read which poles, and no longer does)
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
open(os.path.join(root, "skill_glass.html"), "w").write(html)   # the page the game opens from the Library (app.js renderSkillGlass); rebuild it when crafts, people or places change
print("wrote po/ref/skill_glass_prototype.html", len(html), "bytes;", len(out["crafts"]), "crafts,", len(out["traditions"]), "peoples")
