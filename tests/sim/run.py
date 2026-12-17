#!/usr/bin/env python3
"""The simulator (po/SPEC_cost_lockdown.md §1b): the real game in headless Chrome, with no API.

Every model call the game makes goes to /api/claude with the game's own fingerprint of the prompt
(x-request-hash, CCODE-930). This harness answers it from tests/sim/cassettes/<hash>.json. A call with no
cassette is written out as <hash>.request.json and HELD OPEN, the way a slow model would be, until someone
(Aevi, in a Claude session) writes the answer file; then the game goes on. Nothing leaves the machine:
the site's files come from a local server, /api/me and /api/claude are answered here, and every other request is refused.

Run:  python3 -I tests/sim/run.py tests/sim/scenarios/opening.json [--wait 1200] [--shots DIR]
"""
import argparse, json, os, sys, time, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIM = ROOT / "tests" / "sim"
CASS = SIM / "cassettes"


def CLOCK_MS(s):
    from datetime import datetime
    return int(datetime.fromisoformat(s["clock"].replace("Z", "+00:00")).timestamp() * 1000)


def load_scenario(p):
    s = json.loads(Path(p).read_text())
    s.setdefault("seed", "7")
    s.setdefault("clock", "2026-12-16T22:00:00Z")   # the page's clock is frozen here, so a run tomorrow sends today's prompts
    s.setdefault("acts", [])
    return s


def seed_script(s, char=None):
    """localStorage for the test player and a frozen copy of their character's save."""
    char = char or json.loads((ROOT / s["character"]).read_text())
    prof = json.loads((ROOT / "players" / char["playerKey"] / "profile.json").read_text())
    ls = {
        "singularity.characters": json.dumps([{"id": char["id"], "name": char.get("name"), "level": char.get("level"), "origin": char.get("origin"),
                                               "playerKey": char.get("playerKey"), "updatedAt": CLOCK_MS(s), "portrait": None}]),
        f"singularity.character.{char['id']}": json.dumps(char),
        f"singularity.profile.{char['playerKey']}": json.dumps(prof),
        "singularity.playerKey": char["playerKey"],
        "singularity.artMode": "off",
    }
    ls.update(s.get("localStorage", {}))
    return "(() => { if (sessionStorage.getItem('sim.seeded')) return; sessionStorage.setItem('sim.seeded', '1');" + "".join(
        f"localStorage.setItem({json.dumps(k)}, {json.dumps(v)});" for k, v in ls.items()) + "})();", char


def fingerprint(raw):
    """Each system block's fingerprint, size and mark, and the turn message's: what the churn finder and the
    commit check compare. A block is the unit the cache works in, so a block is the unit we watch."""
    import hashlib
    sysb = raw.get("system") or []
    if isinstance(sysb, str): sysb = [{"text": sysb}]
    blocks = [{"sha": hashlib.sha256(b.get("text", "").encode()).hexdigest()[:12], "chars": len(b.get("text", "")),
               "mark": (b.get("cache_control") or {}).get("ttl", "5m") if b.get("cache_control") else None,
               "head": b.get("text", "")[:60].split("\n")[0]} for b in sysb]
    msgs = raw.get("messages") or []
    tail = json.dumps(msgs, ensure_ascii=False)
    return {"blocks": blocks, "messages": {"sha": hashlib.sha256(tail.encode()).hexdigest()[:12], "chars": len(tail)}}


class Calls:
    def __init__(self, wait_s, dump=None, steps=None, strict=False):
        self.wait_s = wait_s
        self.dump = dump
        self.log = []
        self.prints = []            # one per call, in order: the churn finder and the commit check read these
        self.steps_file = steps     # tests/sim/steps/<scenario>.json: step (task#n) -> the hash last answered there
        self.steps = json.loads(Path(steps).read_text()) if steps and Path(steps).exists() else {}
        self.strict = strict
        self.seen = {}
        self.decline = set()

    def answer(self, route, request):
        h = request.headers.get("x-request-hash") or ""
        task = request.headers.get("x-task") or "?"
        body = request.post_data or "{}"
        if not h:
            self.log.append({"task": task, "hash": None, "result": "refused: no hash (play run?)"})
            return route.fulfill(status=400, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "invalid_request_error", "message": "sim: no x-request-hash; open the game with ?run=replay"}}))
        if task in self.decline:
            # A side call the scenario isn't about, refused at once, as an overloaded API would: the game carries on without it.
            self.log.append({"task": task, "hash": h, "result": "declined"})
            return route.fulfill(status=529, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "overloaded_error", "message": "sim: declined by the scenario"}}))
        self.seen[task] = self.seen.get(task, 0) + 1
        step = f"{task}#{self.seen[task]}"
        raw = json.loads(body).get("raw", json.loads(body))
        self.prints.append({"step": step, "task": task, "hash": h, **fingerprint(raw)})
        f = CASS / f"{h}.json"
        if self.dump:
            # Every request this run made, answered or not, numbered in order: for the size report and for diffing turns.
            n = len(self.log) + 1
            (Path(self.dump) / f"{n:03d}_{task}_{h[:12]}.json").write_text(json.dumps({"task": task, "hash": h, "request": raw}, indent=1))
        if not f.exists():
            # Fable's ask (12-16): an answer survives a prompt edit. No exact match: the answer last given at this same
            # step, marked STALE, and the new request written out so it can be refreshed. --strict turns this off.
            old = self.steps.get(step)
            if old and not self.strict and (CASS / f"{old}.json").exists():
                (CASS / f"{h}.request.json").write_text(json.dumps({"task": task, "hash": h, "stale_from": old, "request": raw}, indent=1))
                print(f"STALE {step} {h[:16]} answered with {old[:16]} (the prompt moved; refresh when it matters)", flush=True)
                self.log.append({"step": step, "task": task, "hash": h, "result": f"stale: answered with {old[:16]}"})
                return route.fulfill(status=200, content_type="application/json", body=(CASS / f"{old}.json").read_text(), headers={"x-model": "sim", "x-replay": "stale"})
            (CASS / f"{h}.request.json").write_text(json.dumps({"task": task, "hash": h, "step": step, "request": raw}, indent=1))
            sysb = raw.get("system") or []
            if isinstance(sysb, str): sysb = [{"text": sysb}]
            marks = [b.get("cache_control", {}).get("ttl", "5m") for b in sysb if b.get("cache_control")]
            print(f"PENDING {step} {h[:16]} model={raw.get('model')} max={raw.get('max_tokens')} "
                  f"blocks={[len(b.get('text', '')) for b in sysb]} marks={marks} chars={len(json.dumps(raw))}", flush=True)
            t0 = time.time()
            while not f.exists() and time.time() - t0 < self.wait_s:
                time.sleep(2)
            if not f.exists():
                self.log.append({"step": step, "task": task, "hash": h, "result": "pending, unanswered"})
                return route.fulfill(status=504, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "api_error", "message": "sim: no answer written in time"}}))
        self.steps[step] = h
        self.log.append({"step": step, "task": task, "hash": h, "result": "answered"})
        return route.fulfill(status=200, content_type="application/json", body=f.read_text(), headers={"x-model": "sim", "x-replay": "1"})

    def save_steps(self):
        if self.steps_file:
            Path(self.steps_file).parent.mkdir(parents=True, exist_ok=True)
            Path(self.steps_file).write_text(json.dumps(self.steps, indent=1, sort_keys=True))


def churn(prints):
    """The churn finder: for each task, call by call, which marked blocks changed since that task's last call.
    A marked block that changes is a cache write; this names the block."""
    last, out = {}, []
    for p in prints:
        prev = last.get(p["task"])
        if prev:
            moved = []
            for i, b in enumerate(p["blocks"]):
                pb = prev["blocks"][i] if i < len(prev["blocks"]) else None
                if not pb or pb["sha"] != b["sha"]:
                    moved.append(f"S{i}{'*' + b['mark'] if b['mark'] else ''} ({b['chars']:,} chars, {b['head'][:40]!r})")
            if len(p["blocks"]) != len(prev["blocks"]):
                moved.append(f"block count {len(prev['blocks'])} -> {len(p['blocks'])}")
            marked = sum(b["chars"] for i, b in enumerate(p["blocks"]) if b["mark"] and (i >= len(prev["blocks"]) or prev["blocks"][i]["sha"] != b["sha"]))
            out.append({"step": p["step"], "moved": moved or ["nothing above the turn's own message"], "rewritten_marked_chars": marked})
        last[p["task"]] = p
    return out


def check(prints, baseline_file):
    """The commit check: this run's fingerprints against the stored ones. Says, in words, what a change costs."""
    if not Path(baseline_file).exists():
        return ["no baseline yet: writing one"]
    base = {p["step"]: p for p in json.loads(Path(baseline_file).read_text())}
    lines = []
    for p in prints:
        b = base.get(p["step"])
        if not b:
            lines.append(f"{p['step']}: a new call (not in the baseline)")
            continue
        for i, blk in enumerate(p["blocks"]):
            ob = b["blocks"][i] if i < len(b["blocks"]) else None
            if not ob or ob["sha"] != blk["sha"]:
                cost = (f"cached ({blk['mark']}): every open session writes ~{blk['chars'] // 4:,} tokens once, plus every marked block after it"
                        if blk["mark"] else "not cached: costs only its own size each call")
                lines.append(f"{p['step']}: S{i} changed ({ob['chars'] if ob else 0:,} -> {blk['chars']:,} chars, {blk['head'][:40]!r}); {cost}")
        if p["messages"]["sha"] != b["messages"]["sha"]:
            lines.append(f"{p['step']}: the turn's message changed ({b['messages']['chars']:,} -> {p['messages']['chars']:,} chars); tail only, no cache cost")
    for step in base:
        if step not in {p["step"] for p in prints}:
            lines.append(f"{step}: no longer called")
    return lines or ["no change to any prompt"]


def blob_sha(data):
    import hashlib
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


class FakeGitHub:
    """The repo as the game's sync sees it (/api/gh/repos/<o>/<r>/contents/<path>), for party scenarios: reads come from an
    in-memory overlay first and the working tree second; writes go to the overlay only, compare-and-swap on the blob sha the
    way GitHub does (409 on a stale sha). Nothing is written to disk and nothing leaves the machine."""
    def __init__(self, host):
        self.host, self.over, self.writes = host, {}, []

    def read(self, path):
        if path in self.over:
            return self.over[path]
        f = ROOT / path
        return f.read_bytes() if f.is_file() else None

    def handle(self, route, req, path):
        import base64
        if path in ("", "/"):
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"default_branch": "main"}))
        if not path.startswith("contents/"):
            return route.fulfill(status=404, content_type="application/json", body=json.dumps({"message": f"sim: {path} not faked"}))
        rel = path[len("contents/"):].split("?")[0]
        if req.method == "GET":
            data = self.read(rel)
            if data is None:
                d = ROOT / rel
                if d.is_dir():
                    names = sorted(set([x.name for x in d.iterdir()] + [k[len(rel) + 1:].split("/")[0] for k in self.over if k.startswith(rel + "/")]))
                    return route.fulfill(status=200, content_type="application/json", body=json.dumps(
                        [{"name": n, "path": f"{rel}/{n}", "type": "dir" if (d / n).is_dir() else "file", "sha": blob_sha(self.read(f"{rel}/{n}") or b"")} for n in names]))
                return route.fulfill(status=404, content_type="application/json", body=json.dumps({"message": "Not Found"}))
            if "raw" in (req.headers.get("accept") or ""):
                return route.fulfill(status=200, content_type="text/plain; charset=utf-8", body=data)
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({
                "name": rel.split("/")[-1], "path": rel, "sha": blob_sha(data), "size": len(data), "encoding": "base64",
                "content": base64.b64encode(data).decode(), "download_url": f"{self.host}/api/raw/{rel}"}))
        if req.method == "PUT":
            b = json.loads(req.post_data or "{}")
            cur = self.read(rel)
            if cur is not None and b.get("sha") != blob_sha(cur):
                return route.fulfill(status=409, content_type="application/json", body=json.dumps({"message": f"{rel} does not match {b.get('sha')}"}))
            data = base64.b64decode(b.get("content", ""))
            self.over[rel] = data
            self.writes.append(rel)
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": {"path": rel, "sha": blob_sha(data)}, "commit": {"sha": "sim"}}))
        return route.fulfill(status=405, content_type="application/json", body=json.dumps({"message": "sim: method not faked"}))


def party_seed(s):
    """A shared scene with every seat's character in it, at one place. Each save is a copy: the scene id and the place are set
    in memory, and the copies only exist inside the fake repo and each seat's localStorage."""
    p = s["party"]
    chars = [json.loads((ROOT / seat["character"]).read_text()) for seat in s["seats"]]
    sid = p.get("sceneId") or f"{p['locationId']}--{s['clock'].replace(':', '-').replace('.', '-')}"
    for c in chars:
        c["sharedSceneId"] = sid
        c["currentLocationId"] = p["locationId"]
        for k in ("tableLock", "tableSay", "partyTime"):
            c.pop(k, None)
    lead = chars[0]
    scene = {"schemaVersion": 1, "sceneId": sid, "locationId": p["locationId"], "createdBy": lead["id"],
             "party": [{"characterId": c["id"], "name": c.get("name"), "playerKey": c.get("playerKey"), "joinedAt": s["clock"]} for c in chars],
             "beats": [], "turn": lead["id"], "encounters": {}, "updatedAt": s["clock"], "closedAt": None, "leader": lead["id"]}
    files = {f"world/scenes/{sid}.json": json.dumps(scene, indent=1).encode()}
    for c in chars:
        files[f"characters/{c['playerKey']}/{c['id']}.json"] = json.dumps(c).encode()
    return chars, files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("scenario")
    ap.add_argument("--wait", type=int, default=1200, help="seconds to hold a pending call open")
    ap.add_argument("--shots", default="/tmp/sim_shots")
    ap.add_argument("--dump", default=None, help="write every request (answered too) here, numbered in order")
    ap.add_argument("--strict", action="store_true", help="no stale answers: a prompt that moved stays pending (for the commit check)")
    ap.add_argument("--churn", action="store_true", help="report which marked blocks change from one call of a task to the next")
    ap.add_argument("--check", action="store_true", help="compare this run's prompt fingerprints with tests/sim/fingerprints/<scenario>.json")
    ap.add_argument("--update", action="store_true", help="with --check: write this run's fingerprints as the new baseline")
    a = ap.parse_args()
    s = load_scenario(a.scenario)
    CASS.mkdir(parents=True, exist_ok=True)
    os.makedirs(a.shots, exist_ok=True)
    party = "seats" in s
    if party:
        chars, files = party_seed(s)
        seats = [(seat["name"], seed_script(s, c)[0]) for seat, c in zip(s["seats"], chars)]
    else:
        init, char = seed_script(s)
        seats = [("you", init)]
    if a.dump: os.makedirs(a.dump, exist_ok=True)
    name = Path(a.scenario).stem
    calls = Calls(a.wait, a.dump, steps=SIM / "steps" / f"{name}.json", strict=a.strict)
    calls.decline = set(s.get("decline", []))
    refused, missing = [], []

    # The site's own files come from a local server (threaded, so the game's ~600 content files load at speed).
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    host = f"http://127.0.0.1:{srv.server_address[1]}"

    gh = FakeGitHub(host)
    if party:
        gh.over.update(files)

    def api(route):
        req = route.request
        u = urlparse(req.url)
        if u.path == "/api/me":
            # A party plays through the repo (the shared scene file), so party scenarios sync, against the fake repo.
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"family": True, "key": True, "sync": party, "email": "sim@sim.local"}))
        if party and u.path.startswith("/api/gh/repos/"):
            rest = u.path[len("/api/gh/repos/"):].split("/", 2)
            return gh.handle(route, req, rest[2] if len(rest) > 2 else "")
        if party and u.path.startswith("/api/raw/"):
            data = gh.read(u.path[len("/api/raw/"):])
            return route.fulfill(status=200 if data is not None else 404, body=data or b"")
        if u.path == "/api/claude":
            return calls.answer(route, req)
        missing.append(u.path)
        return route.fulfill(status=404, content_type="application/json", body="{}")

    def outside(route):
        refused.append(route.request.url[:120])
        return route.abort()

    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pages = {}
        for seat, init in seats:
            # One browser context per seat: its own localStorage, as if each player were on their own device.
            ctx = b.new_context(viewport={"width": s.get("width", 1264), "height": s.get("height", 900)})
            page = ctx.new_page()
            page.route(lambda url: url.startswith(host + "/api/"), api)
            page.route(lambda url: not url.startswith(host), outside)
            page.add_init_script(init)
            page.clock.set_fixed_time(CLOCK_MS(s) / 1000)   # Date is frozen; timers still run
            tag = f"[{seat}] " if party else ""
            page.on("console", lambda m, tag=tag: m.type in ("error", "warning") and "reconcile" not in m.text and print(f"{tag}[console.{m.type}] {m.text[:300]}", flush=True))
            page.on("pageerror", lambda e, tag=tag: print(f"{tag}[pageerror] {str(e)[:400]}", flush=True))
            page.on("requestfailed", lambda r, tag=tag: print(f"{tag}[failed] {r.url[:150]} {r.failure}", flush=True))
            q = f"?run=replay&dice={s['seed']}&mind={s.get('mind', 0)}&art=off" + s.get("query", "")   # CCODE-987: a scenario may turn minds on ("mind": 1), for Recall
            page.goto(f"{host}/index.html{q}", wait_until="domcontentloaded")
            pages[seat] = page
        first = seats[0][0]
        pages[first].wait_for_timeout(s.get("bootMs", 4000))
        n = 0
        def shot(name, seat):
            nonlocal n; n += 1
            pages[seat].screenshot(path=f"{a.shots}/{n:02d}_{seat + '_' if party else ''}{name}.png")
        for seat in pages: shot("boot", seat)
        for act in s["acts"]:
            kind, seat = act.get("do"), act.get("seat", first)
            page = pages[seat]
            if kind == "click":
                try:
                    loc = page.get_by_role(act["role"], name=act["text"], exact=act.get("exact", False)) if act.get("role") else page.get_by_text(act["text"], exact=act.get("exact", False))
                    loc.first.click(timeout=act.get("timeout", 15000 if not act.get("optional") else 4000))
                except Exception as e:
                    if not act.get("optional"): raise
                    print(f"(optional click {act['text']!r} on {seat}: not there)", flush=True)
            elif kind == "fill":
                page.locator(act["selector"]).first.fill(act["value"])
            elif kind == "act":
                # The player's own words in the scene's box, sent as a player sends them.
                page.locator("#freeform-input").fill(act["text"])
                page.locator("#freeform-go").click()
            elif kind == "close":
                # CCODE-987: a seat goes away (its tab closed, as a player who walks off). The others carry on, and one of them tells the next round.
                page.close(); del pages[seat]
                continue
            elif kind == "press":
                page.keyboard.press(act["key"])
            elif kind == "wait":
                page.wait_for_timeout(act["ms"])
            elif kind == "waitText":
                page.get_by_text(act["text"]).first.wait_for(timeout=act.get("timeout", (a.wait + 60) * 1000))
            elif kind == "shots":
                for st in pages: shot(act.get("shot") or "all", st)
                continue
            shot(act.get("shot") or kind, seat)
        b.close()
    if party:
        from collections import Counter
        print("REPO WRITES (fake, in memory):", dict(Counter(gh.writes)), flush=True)
    calls.save_steps()
    print(json.dumps({"calls": calls.log, "refused": refused[:20], "missing": missing[:20]}, indent=1))
    if a.churn:
        print("CHURN (per task, call to call):")
        for c in churn(calls.prints):
            print(f"  {c['step']}: {c['rewritten_marked_chars']:,} marked chars rewritten; " + "; ".join(c["moved"]))
    if a.check:
        bf = SIM / "fingerprints" / f"{name}.json"
        print("PROMPT CHECK:")
        for line in check(calls.prints, bf):
            print("  " + line)
        if a.update or not bf.exists():
            bf.parent.mkdir(parents=True, exist_ok=True)
            bf.write_text(json.dumps(calls.prints, indent=1))


if __name__ == "__main__":
    main()
