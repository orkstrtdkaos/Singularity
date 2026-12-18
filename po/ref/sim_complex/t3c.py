import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re
PLAN = [("I look at him plainly and see what he is hiding in how he stands.", ("Plain Seeing", "reveal")), ("I tell him the one true thing he cannot bear: whoever sent him has already written him off.", ("Unbearable Word", "break")),
        ("I say it again, harder, to his face.", ("Unbearable Word", "strike")), ("I stand on what is actually so and let his feint find nothing.", ("True Ground", "shield")),
        ("I speak the word at him again.", ("Unbearable Word", "strike")), ("Again.", ("Unbearable Word", "strike")), ("Once more.", ("Unbearable Word", "strike")), ("To end it.", ("Unbearable Word", "strike"))]
state = {"i": 0}; first = {}
def extra(task, n, raw):
    if task == "fight-move":
        u = user(raw); moves = dict((int(a), b) for a, b in re.findall(r"(?m)^(\d+)\. ([^\n]*)", u)); want = PLAN[state["i"]][1]
        return {"move": next((k for k, v in moves.items() if all(w.lower() in v.lower() for w in want)), 0)}
    if task == "combat-quick-beat" and task not in first:
        first[task] = 1; print(f"--- combat-quick-beat asks: SYSTEM tail: {system(raw)[-500:]!r}\n    USER: {user(raw)[:700]!r}"); return "The cudgel comes round low and you are already inside it, saying the thing he least wants said."
    if task == "combat-quick-beat": return "He gives a step. The lamps swing on their hooks."
    return None
def line(g):
    t = g.text(); m = re.search(r"driven back \d+ of \d+", t); r = re.search(r"ROUND \d+", t); mo = re.search(r"Momentum — [^\n]*", t); c = g.save()
    return f"{r.group(0) if r else 'no round'} · {m.group(0) if m else 'no meter'} · {mo.group(0)[:40] if mo else ''} · Vell health {c.get('health')} energy {c.get('energy')}"
with Sim("characters/player-8q2q06/char-mxkh6igz.json", base_script(extra), decline=("codex-summarise", "power-mind", "case-file", "person-crafts")) as g:
    to_the_fight(g); g.click("Face the thin man in the grey coat"); g.idle(2500, 3500); print("START:", line(g))
    for rnd in range(1, 8):
        if state["i"] >= len(PLAN) or not g.page.locator("#freeform-input").count(): break
        k = len(g.calls)
        for _ in range(2 if rnd == 1 else 1):
            g.page.locator("#freeform-input").fill(PLAN[state["i"]][0]); g.page.locator("#freeform-go").click(); g.idle(1500, 2500, 30000); state["i"] += 1
        t = g.text(); a = t.find("The turn as it stands"); print(f"ROUND {rnd} built:", t[a: a + 260].replace("\n", " ⏎ ") if a > 0 else "(no turn shown)")
        if not g.click("Execute the turn", role="button", optional=True): print("   no Execute button. buttons:", g.buttons()[8:30]); break
        g.idle(3500, 4500, 120000); print("   calls: " + " | ".join(x.split(' [')[0] + ':' + x.rsplit('] ', 1)[1] for x in g.since(k)))
        print("  ", line(g)); t = g.text(); g.shot(f"r{rnd}")
        rr = re.search(r"(?s)(RESULT|What happened|rolled|▸ You)[^\n]*\n[^\n]*", t); k3 = t.find("THEIR CRAFTS"); print("   their side:", t[k3: k3 + 200].replace("\n", " ⏎ ") if k3 > 0 else "(fight panel gone)")
        if "driven back" not in t: print("   AFTER THE FIGHT, buttons:", g.buttons()[8:26]); print("   text tail:", t[-900:].replace("\n", " ⏎ ")); break
    c = g.save(); print("END. fought:", json.dumps(c.get("fought"))[:500]); print("health", c.get("health"), "energy", c.get("energy"), "xp", c.get("xp"), "| thin man:", json.dumps({x: (c["npcRegistry"].get("thin-man-grey-coat") or {}).get(x) for x in ("statusNote", "status", "dead", "history")})[:400])
    print("errors:", [e for e in g.errors if "529" not in e][:6])
