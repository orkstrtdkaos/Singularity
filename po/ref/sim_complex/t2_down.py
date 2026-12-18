import sys, json; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from drive import Sim; import story
def user(raw):
    u = raw["messages"][-1]["content"]; return u if isinstance(u, str) else "".join(x.get("text", "") for x in u)
def script(task, n, raw):
    if task.startswith("gm-narrate"): return {1: story.T_NEW, 2: story.T_DOWN}.get(n)
    if task == "generate":
        u = user(raw)
        if u.startswith("WHAT'S NEEDED: a tollhand"): return story.G_NPC
        if u.startswith("WHAT'S NEEDED: a counting-vault"): return story.G_LOC
        raise RuntimeError("a generate call this script has no answer for: " + u[:70])
    return None
with Sim("characters/player-8q2q06/char-mxkh6igz.json", script, decline=("codex-summarise", "power-mind", "case-file", "person-crafts")) as g:
    g.enter(); g.act("I step to the foot of the stair and ask the woman trimming the lamp who sent for the lantern."); g.idle(2000, 4000)
    c = g.save(); k = len(g.calls)
    print("AFTER TURN 1 · generated people:", list(c["generated"]["npc"]), "| places:", list(c["generated"]["location"]), "| registry has tor:", "tor-sheer" in c["npcRegistry"], "| held meets:", [h["name"] for h in c["worldState"].get("heldMeets", [])])
    print("  codex topics new-ish:", [k2 for k2 in c["codex"]["topics"] if any(w in k2 for w in ("tor", "undercroft", "marit", "tollhand", "counting"))])
    print("  chips on screen:", [b for b in g.buttons() if any(w in b for w in ("Tor", "Undercroft", "tollhand", "counting", "Marit"))])
    held = [x for x in open(f"{g.dump}/" + sorted(__import__('os').listdir(g.dump))[-1]).read()[:0]]
    g.click("Go down under the stair to the Undercroft of Counted Lamps"); g.idle(2500, 4000); g.shot("t2")
    print("\n".join(g.since(k))); c2 = g.save()
    print("AFTER TURN 2 · at:", c2.get("currentLocationId"), "| Marit registered:", "marit-oskane-vey" in c2["npcRegistry"], "| Tor registered:", "tor-sheer" in c2["npcRegistry"], "| held meets left:", [h["name"] for h in c2["worldState"].get("heldMeets", [])])
    print("  Marit:", {x: (c2["npcRegistry"].get("marit-oskane-vey") or {}).get(x) for x in ("name", "role", "gender", "distinctFrom")}); print("  Tor:", {x: (c2["npcRegistry"].get("tor-sheer") or {}).get(x) for x in ("name", "role", "sex", "age", "homeLocation")})
    print("  encounters:", {k2: (v.get("name"), v.get("type"), v.get("state") or v.get("status")) for k2, v in (c2.get("customEncounters") or {}).items()}, "| active:", json.dumps(c2.get("activeEncounter") or (c2.get("activeScene") or {}).get("encounter") or None)[:200])
    print("  buttons:", g.buttons()[8:26]); print("errors:", [e for e in g.errors if "529" not in e][:6])

