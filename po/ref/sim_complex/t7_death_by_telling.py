import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re, copy
T = {"narration": ("The grey-coat man does not stop at the foot of the stair. The cudgel takes you across the temple before you have your feet set, and the terrace wall is lower than it looked.\n\n"
                   "You go over it backwards. There is a long moment of lamplight turning above you, and Quill's voice, and then the rock.\n\nIt is very quiet at the bottom of the drop."),
     "sceneSummary": "Vell was struck by the thin man in the grey coat and fell from the terrace wall onto the rocks below.", "choices": [story.CH("Try to breathe"), story.CH("Call for Quill", attribute="social", subAttribute="presence"), story.CH("Lie still")],
     "deeds": [], "characterDeltas": {"health": -200, "energy": 0, "xp": 0}, "ledgerEvents": [], "questUpdates": [],
     "scene": story.SCENE("At the foot of the drop below the Lower Terrace, on wet rock, night.", [("Quill", "climbing down, shouting your name")], ["broken lantern glass"], []),
     "npcUpdates": [{"op": "update", "npcId": "thin-man-grey-coat", "here": True, "note": "Struck Vell across the temple with a cudgel; she fell from the terrace wall.", "statusNote": "At the terrace wall, looking down."}],
     "factUpdates": [{"op": "add", "text": "The thin man in the grey coat struck Vell with a cudgel and she fell from the Lower Terrace wall onto the rocks."}], "sceneEnded": False}
first = {}
def extra(task, n, raw):
    if task.startswith("gm-narrate") and n == 1: return T
    if task.startswith("gm-narrate") and n > 1 and "t" not in first: first["t"] = 1; u = user(raw); print("--- THE NEXT TELLING WAS ASKED WITH (tail of its message):", u[-1800:])
    return None
with Sim("characters/player-8q2q06/char-mxkh6igz.json", extra, decline=("codex-summarise", "case-file", "person-crafts", "generate", "power-mind")) as g:
    g.enter(); c0 = g.save(); g.act("I step between the grey-coat man and the stair."); g.idle(4000, 6000, 150000); c = g.save()
    print("calls:", [x["step"] + ":" + x["result"] for x in g.calls]); print("health", c0.get("health"), "→", c.get("health"), "| energy", c0.get("energy"), "→", c.get("energy"), "| status:", c.get("status"), "| deathState:", json.dumps(c.get("deathState"))[:300])
    ws = c.get("worldState") or {}; print("world keys new:", [k for k in ws if k not in (c0.get("worldState") or {})], "| fallenBy:", ws.get("fallenBy"), "| conditions:", json.dumps(c.get("conditions"))[:300])
    t = g.text(); i = t.find("▶ Read aloud"); print("SCREEN:", t[max(0, i - 700): i + 1500].replace("\n", " ⏎ ")); print("BUTTONS:", g.buttons()[8:36]); g.shot("death1"); print("errors:", [e for e in g.errors if "529" not in e][:6])
