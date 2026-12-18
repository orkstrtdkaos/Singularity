import sys, json; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from drive import Sim; import story
def user(raw):
    u = raw["messages"][-1]["content"]; return u if isinstance(u, str) else "".join(x.get("text", "") for x in u)
def system(raw):
    s = raw.get("system") or ""; return s if isinstance(s, str) else "\n".join(b.get("text", "") for b in s)
def base_script(extra=None, tellings=None):
    tellings = tellings or {}
    def script(task, n, raw):
        if extra:
            r = extra(task, n, raw)
            if r is not None: return r
        if task.startswith("gm-narrate"): return {1: story.T_NEW, 2: story.T_DOWN, **tellings}.get(n)
        if task == "generate":
            u = user(raw)
            if u.startswith("WHAT'S NEEDED: a tollhand"): return story.G_NPC
            if u.startswith("WHAT'S NEEDED: a counting-vault"): return story.G_LOC
            raise RuntimeError("no answer for this generate: " + u[:70])
        return None
    return script
def to_the_fight(g):
    g.enter(); g.act("I step to the foot of the stair and ask the woman trimming the lamp who sent for the lantern."); g.idle(2000, 4000)
    g.click("Go down under the stair to the Undercroft of Counted Lamps"); g.idle(2500, 4000)
