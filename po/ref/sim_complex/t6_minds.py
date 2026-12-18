import sys; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from common import *
import re
first = {}; MIND = {"want": "To hear the whole account before she says one word that can be held against her.", "do": "She stays exactly where she is and lets the silence go on.", "say": "\"Read it again. All of it.\"", "hide": "That she already knows whose hand is in the night book.", "wants": "to hear all of it first", "does": "holds still", "says": "Read it again.", "keeps": "that she knows the hand"}
def extra(task, n, raw):
    if task in ("npc-mind", "mind-short"):
        if task not in first: first[task] = 1; print(f"--- first {task}: SYSTEM {system(raw)[-1100:]!r}\n    USER (head) {user(raw)[:700]!r}")
        if task == "npc-mind": return {"wants": "To hear the whole account read before she says one word that can be held against her.", "feels": "Cold, and very clear.", "fears": "The young warden's slate.", "refuses": "To answer on the steps like a hauler.", "does": "She folds her hands in her stole and does not move.", "says": "Read it again. All of it. Then ask me inside.", "hides": "That the wax came from her own pot.", "underneath": {"wants": "the drift fed", "fears": "being stopped before the Choir", "refuses": "to name the thin man's errand", "hides": "that she chose this"}}
        return {"why": "He wants it over before his nerve goes.", "wants": "To say it once more and be done.", "would": "He shifts his weight and looks at the hall door.", "keep": False}
    return None
with Sim("characters/player-8q2q06/char-mxkh6igz.json", extra, mind=1, decline=("codex-summarise", "case-file", "person-crafts", "generate", "power-mind")) as g:
    g.enter(); g.act("I turn to Ilse Corvane Hathe and ask her, plainly, whether she will answer the account here or inside."); g.idle(3000, 5000, 120000)
    print("calls:", [c["step"] + ":" + c["result"] for c in g.calls])
    f = sorted(__import__("glob").glob(g.dump + "/*_gm-narrate.json"))[-1]; r = json.load(open(f)); whole = system(r) + user(r)
    for needle in ("Read it again. All of it", "wax came from her own pot", "folds her hands in her stole", "looks at the hall door", "the drift fed"):
        i = whole.find(needle); print(f"  in the telling's prompt, {needle!r}:", (whole[max(0, i - 260): i + 200].replace("\n", " ⏎ ") if i >= 0 else "not found"))
    print("errors:", [e for e in g.errors if "529" not in e][:5])
