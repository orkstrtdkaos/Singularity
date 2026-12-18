import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re, copy
T = copy.deepcopy(story.T_TIME); T.pop("moveTo"); T["npcUpdates"] = []; T["questUpdates"] = []; T["timeOps"] = {"hoursPassed": 24 * 30, "why": "a month waiting on the terrace for the Council"}
T["narration"] = T["narration"].replace("three days", "a month").replace("third evening", "thirtieth evening"); pm = []
def extra(task, n, raw):
    if task.startswith("gm-narrate") and n == 1: return T
    if task == "power-mind":
        u = user(raw); name = re.search(r"THE POWER: ([^\[]+)", u).group(1).strip(); verbs = [v.strip() for v in (re.search(r"Its verbs \(what its people can do\): ([^.]*)\.", u) or [None, "toll"])[1].split(",")]; pm.append(name)
        return {"aim": "Hold what it has through the season and be paid for it", "why": "It would rather be paid than fight.", "arc": None, "plan": [{"do": f"Put people out to {verbs[i % len(verbs)]}", "verb": verbs[i % len(verbs)]} for i in range(3)], "step": 1, "stances": [], "wantsFromYouNow": "Pay what is asked."}
    if task == "world-tick": print(f"--- world-tick #{n}: SYSTEM tail {system(raw)[-700:]!r}\n    USER {user(raw)[:700]!r}"); return None
    return None
with Sim("characters/player-8q2q06/char-mxkh6igz.json", extra, decline=("codex-summarise", "case-file", "person-crafts", "generate")) as g:
    g.enter(); c0 = g.save(); ws0 = c0.get("worldState") or {}
    g.act("I ask when the whole Council will sit, and I wait for it."); g.idle(5000, 7000, 200000); c1 = g.save(); ws1 = c1.get("worldState") or {}; n1 = len(g.calls)
    t = g.text(); i = t.find("Day "); print("AFTER A MONTH:", t[i: i + 50].replace("\n", " "), "| lastTickDay", ws0.get("lastTickDay"), "→", ws1.get("lastTickDay"), "| energy", c1.get("energy"), "| calls:", [c["step"] + ":" + c["result"] for c in g.calls])
    ch = [k for k in ws1 if json.dumps(ws0.get(k)) != json.dumps(ws1.get(k))]; print("world state keys changed:", ch)
    n1 = len(g.calls); ok = g.click("Sleep (", optional=True); g.idle(6000, 8000, 240000); c2 = g.save(); ws2 = c2.get("worldState") or {}
    t = g.text(); i = t.find("Day "); print("AFTER SLEEPING (button found:", ok, "):", t[i: i + 40].replace("\n", " "), "| calls:", [c["step"] + ":" + c["result"] for c in g.calls[n1:]])
    ch = [k for k in ws2 if json.dumps(ws1.get(k)) != json.dumps(ws2.get(k))]; print("world state keys changed by the sleep:", ch)
    for k in ch[:22]: print("   ", k, ":", json.dumps(ws1.get(k))[:90], "→", json.dumps(ws2.get(k))[:230])
    j = t.find("While you"); j = j if j > 0 else t.find("WORLD"); print("on screen:", t[max(0, t.find("▶ Read aloud") - 900): t.find("▶ Read aloud") + 200].replace("\n", " ⏎ ")[:1300]); g.shot("after_sleep")
    print("power minds asked:", pm); t = g.text(); j = t.find("WORLD"); print("news strip:", [b for b in g.buttons() if "news" in b.lower()][:4])
    print("errors:", [e for e in g.errors if "529" not in e][:6])
