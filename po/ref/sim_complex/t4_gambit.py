import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re
first = {}
def extra(task, n, raw):
    if task == "fight-move": 
        u = user(raw); moves = dict((int(a), b) for a, b in re.findall(r"(?m)^(\d+)\. ([^\n]*)", u)); want = [("Plain Seeing", "reveal"), ("Unbearable Word", "break")][min(n, 2) - 1]
        return {"move": next((k for k, v in moves.items() if all(w.lower() in v.lower() for w in want)), 0)}
    if task.startswith("gm-narrate") and "carry the night book up the stair" in user(raw): return story.T_TIME
    if task == "power-mind":
        u = user(raw); verbs = [v.strip() for v in (re.search(r"Its verbs \(what its people can do\): ([^.]*)\.", u) or [None, "toll"])[1].split(",")]; ids = re.findall(r"\[((?:power|faction)_[a-z_]+)\]", u)[1:3]
        return {"aim": "Hold what it has through the season and be paid for it", "why": "It would rather be paid than fight, and the season favours waiting.", "arc": None,
                "plan": [{"do": f"Put people on the road to {verbs[i % len(verbs)]}", "verb": verbs[i % len(verbs)]} for i in range(3)], "step": 1, "stances": [{"id": i, "stance": "wary"} for i in ids], "wantsFromYouNow": "Pay what is asked and carry no tales."}
    if task == "case-file":
        u = user(raw)
        if '"told"' in system(raw): return {"told": [{"n": int(x), "came": "open"} for x in re.findall(r"(?m)^(\d+)\. ", u.split("THE TELLINGS")[0])]}
        qs = re.findall(r"(?m)^(\d+)\. ([^\n]+)", u.split("WHO GOES WITH")[0])
        return {"cases": [{"n": int(a), "is": "mystery", "to": 2, "answer": "A clerk of the Council's own table signed it with his left hand.", "because": "He owed the grey-coat man's paymaster and was told it was one lantern.", "by": [], "why": "debt",
                           "clues": [{"what": "ink on a left thumb", "where": "the Council's side door"}, {"what": "a second purse", "where": "the lamp store"}], "herring": "Marit's own ring of keys", "really": "It was never about the lantern.",
                           "end": {"how": "found", "what": "the clerk's left-hand signature in the day book", "who": None}, "left": {"how": "somebody", "what": "he leaves the terrace by the lower road", "who": "the clerk", "days": 4}} for a, b in qs]}
    if task.startswith("gm-narrate") and "skill-battle with the thin man" in user(raw) and "has resolved" in user(raw): return story.T_AFTER
    if task == "intent-parse" and n > 1:
        if "intent" not in first: first["intent"] = 1; print(f"--- intent-parse #{n}: SYSTEM tail {system(raw)[-900:]!r}\n    USER {user(raw)[:900]!r}")
        if "steps" in system(raw).lower() and '"steps"' in system(raw):
            k = len(re.findall(r"(?m)^\s*\d+[.)] ", user(raw))) or 3
            one = lambda i: {"label": f"step {i}", "attribute": ["practical", "practical", "social"][(i - 1) % 3], "subAttribute": ["craft", "craft", "presence"][(i - 1) % 3], "axes": {}, "difficulty": "normal", "intentTags": ["prepare"], "abilityId": None, "spend": "standard", "comboAbilities": [], "novelUse": False, "trivial": False, "feasible": True}
            return {"steps": [one(i) for i in range(1, k + 1)]}
    if task not in ("intent-parse", "fight-move", "generate", "canon-keeper", "continuity", "regard", "npc-sex") and not task.startswith("gm-narrate") and task not in first:
        first[task] = 1; print(f"--- first {task}: SYSTEM tail {system(raw)[-500:]!r}\n    USER {user(raw)[:500]!r}")
    return None
with Sim("characters/player-8q2q06/char-mxkh6igz.json", base_script(extra), decline=("codex-summarise", "power-mind", "case-file", "person-crafts")) as g:
    to_the_fight(g); g.click("Face the thin man in the grey coat"); g.idle(2500, 3500)
    for w in ("I look at him plainly and see what he is hiding in how he stands.", "I tell him the one true thing he cannot bear."):
        g.page.locator("#freeform-input").fill(w); g.page.locator("#freeform-go").click(); g.idle(1500, 2500, 30000)
    g.click("Execute the turn", role="button"); g.idle(3500, 4500, 120000); c = g.save()
    print("AFTER THE FIGHT · thin man:", (c["npcRegistry"]["thin-man-grey-coat"] or {}).get("statusNote"), "| xp", c.get("xp"), "| deeds", len(c.get("deeds") or []), "| gambit in save:", json.dumps(c.get("gambit") or c.get("activeGambit") or (c.get("activeScene") or {}).get("gambit"))[:300])
    b = g.buttons(); print("BUTTONS:", b[8:34]); t = g.text(); i = t.find("Get the night book"); print("GAMBIT ON SCREEN:", t[max(0, i - 300): i + 900].replace("\n", " ⏎ ") if i > 0 else "(goal text not on screen)"); g.shot("gambit_offer")
    vals = g.page.evaluate("[...document.querySelectorAll('input[type=text],textarea')].filter(e=>e.offsetParent).map(e=>e.value.slice(0,90))"); print("BOARD FIELDS:", vals)
    k = len(g.calls); g.click("Assess plan", role="button"); g.idle(2500, 3500, 60000); print("ASSESS calls: " + " | ".join(x.split(' [')[0] + ':' + x.rsplit('] ', 1)[1] for x in g.since(k)))
    t = g.text(); i = t.find("+ step"); print("AFTER ASSESS:", t[max(0, i - 1200): i + 500].replace("\n", " ⏎ ")); g.shot("gambit_assessed")
    k = len(g.calls); g.click("Run it", role="button"); g.idle(4000, 5000, 150000); print("RUN calls: " + " | ".join(x.split(' [')[0] + ':' + x.rsplit('] ', 1)[1] for x in g.since(k)))
    t = g.text(); print("AFTER RUN, buttons:", g.buttons()[8:30]); i = t.find("▶ Read aloud"); print("SCREEN:", t[i: i + 1500].replace("\n", " ⏎ ")); g.shot("gambit_run")
    for turn in range(8):
        b = g.buttons(); t = g.text()
        dec = [x for x in b if x.startswith(("Fallback", "Adapt", "Accept the failure", "Abandon"))]
        if not dec: break
        i = t.find("STEP"); print(f"  DECISION {turn + 1}: screen: " + t[max(0, t.find("Plan a Gambit")): ][:700].replace("\n", " ⏎ ")); pick = dec[0]; k = len(g.calls)
        g.click(pick[:28]); g.idle(3500, 4500, 150000); print(f"    chose: {pick[:60]} → calls: " + " | ".join(x.split(' [')[0] + ':' + x.rsplit('] ', 1)[1] for x in g.since(k)))
    t = g.text(); print("FINAL buttons:", g.buttons()[8:26]); i = t.find("▶ Read aloud"); print("FINAL SCREEN:", t[max(0, i - 600): i + 900].replace("\n", " ⏎ ")); g.shot("gambit_done")
    f = sorted(__import__("glob").glob(g.dump + "/*_gm-narrate.json"))[-1]; r = json.load(open(f)); u = user(r); print("WHAT THE STORYTELLER WAS TOLD ABOUT THE PLAN:", u[-1500:])
    c2 = g.save(); print("energy", c.get("energy"), "→", c2.get("energy"), "of max", c2.get("maxEnergy"), "| level", c.get("level"), "→", c2.get("level"), "| xp", c.get("xp"), "→", c2.get("xp"), "| purse", c2.get("purse"))
    tk = lambda s_: {k: s_.get(k) for k in ("worldDay", "day", "hour", "clock") if k in s_}; ws = c2.get("worldState") or {}; print("clock keys:", {k: v for k, v in c2.items() if k in ("worldDay", "day", "worldHour", "timeOfDay", "worldClock")}, "| ws:", {k: ws.get(k) for k in ("day", "lastTickDay", "tickDay", "season") if k in ws})
    k = len(g.calls); g.act("I carry the night book up the stair myself and ask when the whole Council will sit."); g.idle(4000, 6000, 180000)
    print("TIME TURN calls:\n  " + "\n  ".join(g.since(k))); c3 = g.save(); ws3 = c3.get("worldState") or {}; t = g.text(); i = t.find("Day "); print("header:", t[i: i + 60].replace("\n", " "), "| at:", c3.get("currentLocationId"), "| energy", c3.get("energy"), "health", c3.get("health"))
    diff = {k2: (str(ws.get(k2))[:60], str(ws3.get(k2))[:60]) for k2 in ws3 if json.dumps(ws.get(k2)) != json.dumps(ws3.get(k2))}; print("WORLD STATE keys that changed over three days:", list(diff)[:40])
    for k2 in ("arcStageSeen", "figureCares", "newsLog", "worldNews", "digest", "powersSeen", "tickLog"):
        if k2 in diff: print("   ", k2, "→", diff[k2][1])
    news = [b for b in g.buttons() if "news" in b.lower() or "while" in b.lower()]; j = t.find("While you"); print("news on screen:", t[j: j + 500].replace("\n", " ⏎ ") if j > 0 else news)
    print("errors:", [e for e in g.errors if "529" not in e][:6])
