#!/usr/bin/env python3
"""Answers the simulator's pending calls with plain stand-in answers, for runs that measure the prompt rather than the
story (the churn finder, the commit check). Run beside tests/sim/run.py. The telling's stand-in moves the scene the way
play does (a person's situation and what passed between you change every beat), so the sheets churn as they would.

Not for story runs: those answers are written by hand.
    python3 -I tests/sim/autoanswer.py [--seconds 900] [--misbehave wrong-field|cut-off|stops-short --on 2]

--misbehave answers one telling (the --on'th this run answers) the way the model has really gone wrong, so a run shows
what the game does with it: the telling filed under the wrong field name; an answer cut off half way (max_tokens);
a telling that stops before the money it promises moves.
"""
import argparse, glob, json, re, time
from pathlib import Path

CASS = Path(__file__).resolve().parent / "cassettes"


def msg(text, model):
    return {"id": "msg_sim", "type": "message", "role": "assistant", "model": model, "content": [{"type": "text", "text": text}],
            "stop_reason": "end_turn", "stop_sequence": None, "usage": {"input_tokens": 0, "output_tokens": 50}}


def present(text):
    """Known people's ids present in the scene, from the prompt's own brackets."""
    return sorted(set(re.findall(r"\[([a-z]+(?:-[a-z]+)+)\]", text)))[:3]


def answer(r, n):
    """`n`: which call this run answers (the stand-in's beat number)."""
    task, raw = r["task"], r["request"]
    um = raw["messages"][-1]["content"]
    um = um if isinstance(um, str) else "".join(x.get("text", "") for x in um)
    allsys = "".join(b.get("text", "") for b in (raw.get("system") or []) if isinstance(b, dict))
    if task == "intent-parse":
        act = re.search(r'Player action: "(.*)"', um)
        return {"label": (act.group(1) if act else "Look around")[:80], "attribute": "mental", "subAttribute": "wits", "axes": {},
                "difficulty": "easy", "intentTags": ["investigate"], "abilityId": None, "spend": "standard", "comboAbilities": [],
                "novelUse": False, "trivial": True, "ownWork": None, "doneBy": None, "against": None, "askInDoubt": False,
                "travelTo": None, "feasible": True}
    if task == "canon-keeper":
        nums = [int(x) for x in re.findall(r"(?m)^(\d+)\. ", um)][-4:]
        return {"bears": nums, "over": []}
    if task == "continuity":
        return {"against": [], "out": []}
    if task == "npc-sex":
        return {}   # CCODE-943's read: a stand-in reads nobody, so the game moves on at once and guesses nothing
    if task == "party-recall":
        # CCODE-951: one line from a real entry, and one from an entry that isn't there, which the engine must drop and count
        first = re.search(r"(?m)^(\d+)[.):] ", allsys)
        return {"lines": ([{"from": int(first.group(1)), "text": f"Stand-in recall {n}: what that entry says."}] if first else [])
                         + [{"from": 99999, "text": "A line from no entry, to be dropped."}]}
    if task == "regard":
        k = len(re.findall(r"(?m)^\d+\. ", um)) or 1
        return {"people": [{"n": i, "it": "neither", "want": "", "did": "", "cost": "", "against": "", "fails": "", "helped": False} for i in range(1, k + 1)]}
    if task == "party-round" or "PEOPLE ARE PLAYING THIS SCENE" in um:
        # One telling for the whole table: names come from the round's own roster ("- Name (…)" lines under its heading).
        head = um.split("PEOPLE ARE PLAYING THIS SCENE", 1)[1]
        names = re.findall(r"(?m)^- ([^(\n]+?) \(", head.split("\n\n", 1)[0])[:6] or ["Somebody"]
        first = lambda nm: nm.split()[0]
        ch = lambda label: {"label": label, "attribute": "mental", "subAttribute": "wits", "axes": {}, "difficulty": "normal", "against": None,
                            "intentTags": ["investigate"], "abilityId": None, "spend": "standard", "energyCost": None, "trivial": False}
        shared = "\n\n".join(f"{nm} keeps to the terrace wall while the lantern comes on, round {n}, and the wardens watch the steps. "
                              f"{first(nm)} does what {first(nm)} came to do, and the others see it done." for nm in names)
        return {"shared": f"(Stand-in round {n}.) " + shared, "summary": f"Stand-in round {n}: " + ", ".join(names) + " at the terrace.",
                "private": {nm: f"You notice the lantern's light on the wet stone (round {n})." for nm in names},
                "choices": {nm: [ch(f"{first(nm)}: look closer"), ch(f"{first(nm)}: ask the wardens"), ch(f"{first(nm)}: wait and watch")] for nm in names},
                "ops": {nm: {"characterDeltas": {"health": 0, "energy": 0, "xp": 5}} for nm in names},
                "world": {"scene": {"setting": f"The Lower Terrace in the evening, round {n}.", "npcsPresent": [], "objects": ["the lantern"], "threads": []},
                          "placeUpdates": [{"note": f"A lantern set on the terrace wall in round {n}."}]},
                "apart": {}, "people": [], "facts": [{"op": "add", "text": f"In round {n} a lantern was set on the terrace wall."}]}
    if task == "world-tick":
        return None
    if task.startswith("gm-narrate") or task == "party-round":
        who = [p for p in present(allsys) if p not in ("test-char",)][:2]
        ch = lambda label: {"label": label, "attribute": "mental", "subAttribute": "wits", "axes": {}, "difficulty": "normal", "against": None,
                            "intentTags": ["investigate"], "abilityId": None, "spend": "standard", "energyCost": None, "trivial": False,
                            "ownWork": None, "encounterId": None, "doneBy": None, "askInDoubt": False, "emergenceId": None, "from": None, "says": None}
        # Three whole paragraphs: a one-line telling makes the game ask for the rest (a second call), which real tellings mostly don't.
        para = ("You keep to the edge of the causeway where the stones are dry, and the wind off the water pushes at your coat. "
                "Somebody's chalk mark is still on the slab, and the light has gone the grey of wet slate.")
        return {"narration": f"(Stand-in telling {n}.) " + "\n\n".join([para] * 3),
                "sceneSummary": f"Stand-in beat {n}.",
                "choices": [ch("Look more closely"), ch("Ask about it"), ch("Wait and watch")],
                "deeds": [], "ledgerEvents": [], "questUpdates": [],
                "npcUpdates": [{"op": "update", "npcId": p, "here": True, "note": f"Beat {n}: they watched you work and said little.",
                                "learned": [f"On beat {n} they saw you study the slab."], "statusNote": f"Waiting by the slab (beat {n})."} for p in who],
                # What play sends most beats besides people: the scene as it stands, a durable note on the place, a fact.
                "scene": {"setting": f"On the causeway by the reset slab, beat {n}; the light going grey.", "room": None,
                          "npcsPresent": [{"name": p.replace("-", " ").title(), "state": f"waiting (beat {n})"} for p in who],
                          "objects": ["the reset slab", f"a chalk mark made on beat {n}"], "threads": ["what lies under the reset slab"]},
                "placeUpdates": [{"note": f"A chalk mark on the slab's edge, made on beat {n}."}],
                "factUpdates": [{"op": "add", "text": f"On beat {n} a chalk mark was made on the reset slab's edge."}],
                # Something won, lost or learned: a little XP every beat, an item on beat 2, money on beat 3 (rows marked `scene` change with these).
                "characterDeltas": {"health": 0, "energy": 0, "xp": 5,
                                    "inventoryAdd": ([{"name": "stub of chalk", "kind": "misc", "description": "Grey chalk from the slab's foot."}] if n == 2 else [])},
                "exchangeOps": ([{"op": "receive", "amount": 3, "origin": "paid", "to": "you"}] if n % 2 == 1 and n > 1 else [])}
    return None


def misbehave(kind, ans, model):
    """One telling gone wrong the way past ones have. → the message to send."""
    if kind == "wrong-field":
        ans = dict(ans); ans["story"] = ans.pop("narration")
        return msg(json.dumps(ans), model)
    if kind == "cut-off":
        text = json.dumps(ans); m = msg(text[: len(text) // 2], model)
        m["stop_reason"] = "max_tokens"; return m
    if kind == "stops-short":
        ans = dict(ans)
        ans["narration"] = "She names the price for the lantern, three scrip, and you nod. You reach for your purse and"
        ans["exchangeOps"] = [{"op": "pay", "amount": 3, "to": "the lantern-seller"}]
        return msg(json.dumps(ans), model)
    raise SystemExit(f"no such misbehaviour: {kind}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seconds", type=int, default=900)
    ap.add_argument("--misbehave", choices=["wrong-field", "cut-off", "stops-short"])
    ap.add_argument("--on", type=int, default=1, help="which telling this run answers goes wrong (1 = the first)")
    a = ap.parse_args()
    t0, n, told, done = time.time(), 0, 0, set()
    while time.time() - t0 < a.seconds:
        for f in sorted(glob.glob(str(CASS / "*.request.json")), key=lambda p: Path(p).stat().st_mtime if Path(p).exists() else 0):
            try:
                r = json.loads(Path(f).read_text())
            except (ValueError, OSError):
                continue   # still being written, or already gone: next pass
            h = r["hash"]
            if h in done or (CASS / f"{h}.json").exists():
                continue
            n += 1
            try:
                ans = answer(r, n)
            except Exception as e:
                print(f"error answering {r.get('task')} {h[:12]}: {e!r}", flush=True)
                done.add(h); continue
            if ans is None:
                print(f"skip {r['task']} {h[:12]} (no stand-in for this task)", flush=True)
                done.add(h); continue
            model = r["request"].get("model")
            out, how = msg(json.dumps(ans), model), "answered"
            if r["task"].startswith("gm-narrate") or r["task"] == "party-round":
                told += 1
                if a.misbehave and told == a.on:
                    out, how = misbehave(a.misbehave, ans, model), f"MISBEHAVED ({a.misbehave})"
            (CASS / f"{h}.json").write_text(json.dumps(out))
            done.add(h)
            print(f"{how} {r['task']} {h[:12]}", flush=True)
        time.sleep(1)


if __name__ == "__main__":
    main()
