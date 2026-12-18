import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re, copy
T = copy.deepcopy(story.T_DOWN); T["npcUpdates"] = [T["npcUpdates"][2]]; T.pop("moveTo"); T["codexUpdates"] = []; T["questUpdates"] = []
T["narration"] = "A man in a grey coat comes off the bottom step with a long knife held low. \"Nobody reads that page and walks,\" he says. He means it.\n\nIlse does not move. Quill shouts your name.\n\nHe is already inside your reach."
T["newEncounter"] = {"type": "duel", "flavor": "fight", "name": "The Knife on the Stair", "setup": "He has been paid to kill whoever read the page.", "lethal": True, "strike": True,
                     "opponent": {"name": "the thin man in the grey coat", "health": 90, "threat": 98, "yieldAt": 0, "fleeDifficulty": 95, "pursuit": "always", "tacticTags": ["rush", "feint", "finish"]}}
KILL = {"narration": "You get one hand onto the bottom step. He does not hurry. The knife goes in under the ribs, once, the way a man does it who has done it before, and he wipes it on your coat.\n\nQuill is screaming somewhere above. The lamp on its hook swings and steadies.\n\nThe blue ink is still wet on your cuff.",
        "sceneSummary": "The thin man in the grey coat killed Vell Saumblau at the foot of the terrace stair.", "choices": [], "deeds": [], "characterDeltas": {}, "ledgerEvents": [], "questUpdates": [],
        "scene": story.SCENE("The foot of the terrace stair, night; Vell lies on the bottom step.", [("the thin man in the grey coat", "wiping his knife"), ("Quill", "above, screaming")], ["the swinging lamp"], []),
        "npcUpdates": [{"op": "update", "npcId": "thin-man-grey-coat", "here": True, "note": "Killed Vell Saumblau with a knife at the foot of the terrace stair.", "statusNote": "Standing over the body."}],
        "factUpdates": [{"op": "add", "text": "The thin man in the grey coat killed Vell Saumblau with a knife at the foot of the Lower Terrace stair."}], "strikeOps": [{"outcome": "killed", "told": True}], "sceneEnded": True}
first = {}
def extra(task, n, raw):
    if task.startswith("gm-narrate") and n == 1: return T
    if task.startswith("gm-narrate") and "crawl for the stair" in user(raw): return KILL
    if task == "fight-move":
        u = user(raw); moves = dict((int(a), b) for a, b in re.findall(r"(?m)^(\d+)\. ([^\n]*)", u))
        if "moves" not in first: first["moves"] = 1; print("--- the plain moves on the list:", [f"{k}. {v[:60]}" for k, v in moves.items() if "(a craft)" not in v])
        want = "Size them up" if "watch" in u.split("THE MOVES")[0] else "Talk to them"
        return {"move": next((k for k, v in moves.items() if want in v and "(a craft)" not in v), 0)}
    if task.startswith("gm-narrate") and ("has resolved" in user(raw) or "dead" in user(raw)[-2500:].lower()) and "t" not in first: first["t"] = 1; print("--- TOLD TO THE STORYTELLER AT THE END:", user(raw)[-2200:])
    if task not in first and task not in ("fight-move", "intent-parse", "canon-keeper", "continuity", "regard", "npc-sex", "combat-quick-beat") and not task.startswith("gm-narrate"): first[task] = 1; print(f"--- first {task}: {user(raw)[:500]!r}")
    return None
def line(g):
    t = g.text(); r = re.search(r"ROUND \d+", t); c = g.save(); m = re.search(r"(driven back|worn down|blood)[^\n]{0,40}", t)
    return f"{r.group(0) if r else 'no round'} · Vell health {c.get('health')} energy {c.get('energy')} status {c.get('status')} · {m.group(0) if m else ''}"
def deadly(d):
    for k in d["byAggressor"]: d["byAggressor"][k] = {"revived": 0, "spared": 0, "left_for_dead": 0, "slain": 10}
    return d
with Sim("characters/player-8q2q06/char-mxkh6igz.json", extra, overrides={"rules/incapacitation.json": deadly}, decline=("codex-summarise", "case-file", "person-crafts", "generate", "power-mind")) as g:
    g.enter(); g.act("I step between the grey-coat man and the stair."); g.idle(3000, 4500, 120000); print("offered:", [b for b in g.buttons() if "Face" in b or "Leave" in b or "Send" in b or "Flee" in b or "Run" in b][:6])
    g.click("Face the thin man in the grey coat"); g.idle(2500, 3500); print("START:", line(g)); t = g.text(); i = t.find("⚔ The Knife"); print("  header:", t[i: i + 260].replace("\n", " ⏎ "))
    for rnd in range(1, 16):
        if not g.page.locator("#freeform-input").count() or "ROUND" not in g.text(): break
        k = len(g.calls)
        for w in (["I watch him."] if rnd == 1 else []) + ["I do nothing clever. I just stand there."]:
            g.page.locator("#freeform-input").fill(w); g.page.locator("#freeform-go").click(); g.idle(1200, 2000, 30000)
        if rnd == 1: t = g.text(); a = t.find("The turn as it stands"); print("  turn built:", t[a: a + 240].replace("\n", " ⏎ "))
        if not g.click("Execute the turn", role="button", optional=True): print("   no Execute. buttons:", g.buttons()[8:30]); break
        g.idle(3000, 4000, 120000); print(f"R{rnd}:", line(g), "clock", {k: g.save().get("clock", {}).get(k) for k in ("day", "hour")}, "| calls:", [x["step"].split("#")[0] for x in g.calls[k:]])
    c = g.save(); ws = c.get("worldState") or {}; t = g.text()
    print("AFTER GOING DOWN · status:", c.get("status"), "| health", c.get("health"), "energy", c.get("energy"), "| deathState:", json.dumps(c.get("deathState"))[:300], "| last:", json.dumps(c.get("lastIncapacitation"))[:400])
    print("  fallenBy:", ws.get("fallenBy"), "| pledges:", json.dumps(c.get("pledges"))[:200])
    print("  on screen, any word of death:", [w for w in ("dead", "died", "death", "slain", "killed", "threshold", "fallen") if w in t.lower()])
    def st(tag):
        c = g.save(); ws = c.get("worldState") or {}; t = g.text(); top = t[max(0, t.find("⚙ Author") + 9): t.find("▶ Read aloud")].replace("\n", " ⏎ ")[:520]
        print(f"{tag}: status {c.get('status')} health {c.get('health')} energy {c.get('energy')} day {c.get('clock', {}).get('day')} | deathState {json.dumps(c.get('deathState'))[:230]}"); print("    top of screen:", top)
        return c
    for i, words in enumerate(["I try to open my eyes.", "I listen for Quill."], 1):
        k = len(g.calls); g.act(words); g.idle(4000, 5500, 150000); c = st(f"DEAD TURN {i}"); print("    calls:", [x["step"] + ":" + x["result"] for x in g.calls[k:]])
        f = sorted(__import__("glob").glob(g.dump + "/*_gm-narrate.json"))[-1]; r = json.load(open(f)); whole = system(r) + user(r); j = whole.find("THE CHARACTER IS DEAD"); print("    storyteller told:", whole[j: j + 900].replace("\n", " ⏎ ") if j > 0 else "(no death block)")
    k = len(g.calls); ok = g.click("Sleep (", optional=True); g.idle(5000, 7000, 200000); c = st(f"AFTER SLEEP (button there: {ok})"); print("    calls:", [x["step"] + ":" + x["result"] for x in g.calls[k:]]); print("    news/reviver:", json.dumps(c.get("lastIncapacitation"))[:200], "| ws keys w/ come:", [x for x in (c.get("worldState") or {}) if "come" in x.lower() or "rescue" in x.lower() or "fallen" in x.lower()])
    g.click("Characters", exact=True); g.page.wait_for_timeout(2500); t = g.text(); i = t.find("Vell"); print("CHARACTER LIST:", t[max(0, i - 200): i + 500].replace("\n", " ⏎ ")); g.shot("list")
    print("errors:", [e for e in g.errors if "529" not in e][:6])
