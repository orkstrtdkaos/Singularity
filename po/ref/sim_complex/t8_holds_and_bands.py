import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re
B = lambda narr, **ops: {"narration": narr, "sceneSummary": narr.split("\n")[0][:160], "choices": [story.CH("Walk the new wall"), story.CH("Count the hands again"), story.CH("Send word to the Fell Pell")], "deeds": [], "characterDeltas": {"xp": 5}, "ledgerEvents": [], "questUpdates": [],
                         "scene": story.SCENE("Millbrook, by the mill race, a grey morning.", [], ["the mill race"], []), "npcUpdates": [], "factUpdates": [], "sceneEnded": False, **ops}
T1 = B("The miller's widow puts the deed in your hand herself. The old fulling yard above the race is yours to keep, post and all, on the understanding that the wheel is mended by midsummer.\n\nBy noon your people have a line of stakes along the lane side, and by dusk it is a wall a man would have to climb.\n\nYou set four of the Fellowship to walk it by night.",
       holdingOps=[{"op": "claim", "id": "the-fulling-yard", "kind": "post", "name": "The Fulling Yard", "locationId": "millbrook", "steward": None, "obligation": "The mill wheel mended by midsummer."},
                   {"op": "feature", "id": "the-fulling-yard", "featureKind": "wall", "count": 1, "by": "you"}, {"op": "feature", "id": "the-fulling-yard", "featureKind": "sentries", "count": 4, "by": "you"}],
       factUpdates=[{"op": "add", "text": "Silas Weir holds the Fulling Yard at Millbrook, on condition the mill wheel is mended by midsummer."}])
T2 = B("Word comes down the lane before the men do: forty of the Gralloch's reavers, on foot, wanting the wheel-iron. You call the Fellowship out and raise every hand in Millbrook that will carry a bill-hook.\n\nThey meet at the ford. It is over before the light goes.\n\nYou count your own afterwards, and it takes a while.",
       bandOps=[{"op": "clash", "id": "fellowship-of-the-fell-pell", "against": 40, "quality": 1}])
def extra(task, n, raw):
    if task.startswith("gm-narrate"): return {1: T1, 2: T2}.get(n)
    return None
def holds(c): return [(h.get("name"), h.get("kind"), h.get("locationId"), [f.get("kind") + (f"×{f.get('count')}" if f.get("count") else "") for f in (h.get("features") or [])], h.get("obligation")) for h in (c.get("holdings") or [])]
def bands(c): return [{k: b.get(k) for k in ("id", "name", "count", "quality", "called", "wounded", "lost", "locationId") if b.get(k) is not None} for b in (c.get("bands") or [])]
with Sim("characters/player-s9z9u1/char-mrhs8286.json", extra, decline=("codex-summarise", "case-file", "person-crafts", "generate", "power-mind")) as g:
    g.enter("Erik"); c0 = g.save(); print("BEFORE holdings:", holds(c0)); print("BEFORE bands:", bands(c0)); print("at", c0.get("currentLocationId"), "| purse", c0.get("purse"))
    g.act("I take the deed for the fulling yard and set my people to wall it."); g.idle(4000, 5500, 150000); c1 = g.save()
    print("AFTER THE CLAIM · calls:", [x["step"] + ":" + x["result"] for x in g.calls]); print("  holdings:", [h for h in holds(c1) if h not in holds(c0)]); t = g.text(); i = t.find("▶ Read aloud"); print("  lines above the telling:", t[max(0, i - 500): i].replace("\n", " ⏎ "))
    print("  the new hold, whole:", json.dumps(next((h for h in c1.get("holdings") or [] if "Fulling" in (h.get("name") or "")), None))[:900])
    k = len(g.calls); g.act("I call the Fellowship out and meet the reavers at the ford."); g.idle(4000, 5500, 150000); c2 = g.save()
    print("AFTER THE CLASH · calls:", [x["step"] + ":" + x["result"] for x in g.calls[k:]]); print("  bands:", bands(c2)); t = g.text(); i = t.find("▶ Read aloud"); print("  lines above the telling:", t[max(0, i - 900): i].replace("\n", " ⏎ ")); print("  band notes:", c2.get("_bandNotes"), "| deeds +", len(c2.get("deeds") or []) - len(c0.get("deeds") or []))
    print("  the Fellowship, whole:", json.dumps(next(b for b in c2["bands"] if b["id"].startswith("fellowship")))[:900]); print("  news:", json.dumps((c2.get("worldState") or {}).get("news", [])[-2:])[:500])
    f = sorted(__import__("glob").glob(g.dump + "/*_gm-narrate*.json"))[-1]; r = json.load(open(f)); whole = system(r) + user(r); j = whole.find("BANDS"); print("  what the storyteller is told of bands:", whole[j - 100: j + 900].replace("\n", " ⏎ ") if j > 0 else "(nothing found under BANDS)")
    k = len(g.calls); ok = g.click("Sleep (", optional=True); g.idle(5000, 7000, 200000); c3 = g.save(); print("AFTER A SLEEP (button:", ok, ") bands:", bands(c3), "| band notes:", c3.get("_bandNotes"), "| purse", c3.get("purse"))
    print("  buttons:", [b for b in g.buttons() if any(w in b.lower() for w in ("hold", "band", "legion", "muster", "garrison"))][:10]); g.shot("clash"); print("errors:", [e for e in g.errors if "529" not in e][:6])
