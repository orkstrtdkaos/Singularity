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


def seed_script(s):
    """localStorage for the test player and a frozen copy of their character's save."""
    char = json.loads((ROOT / s["character"]).read_text())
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


class Calls:
    def __init__(self, wait_s, dump=None):
        self.wait_s = wait_s
        self.dump = dump
        self.log = []

    def answer(self, route, request):
        h = request.headers.get("x-request-hash") or ""
        task = request.headers.get("x-task") or "?"
        body = request.post_data or "{}"
        if not h:
            self.log.append({"task": task, "hash": None, "result": "refused: no hash (play run?)"})
            return route.fulfill(status=400, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "invalid_request_error", "message": "sim: no x-request-hash; open the game with ?run=replay"}}))
        f = CASS / f"{h}.json"
        if self.dump:
            # Every request this run made, answered or not, numbered in order: for the size report and for diffing turns.
            n = len(self.log) + 1
            (Path(self.dump) / f"{n:03d}_{task}_{h[:12]}.json").write_text(json.dumps({"task": task, "hash": h, "request": json.loads(body).get("raw", json.loads(body))}, indent=1))
        if not f.exists():
            req = json.loads(body)
            raw = req.get("raw", req)
            (CASS / f"{h}.request.json").write_text(json.dumps({"task": task, "hash": h, "request": raw}, indent=1))
            sysb = raw.get("system") or []
            if isinstance(sysb, str): sysb = [{"text": sysb}]
            marks = [b.get("cache_control", {}).get("ttl", "5m") for b in sysb if b.get("cache_control")]
            print(f"PENDING {h[:16]} task={task} model={raw.get('model')} max={raw.get('max_tokens')} "
                  f"blocks={[len(b.get('text', '')) for b in sysb]} marks={marks} chars={len(json.dumps(raw))}", flush=True)
            t0 = time.time()
            while not f.exists() and time.time() - t0 < self.wait_s:
                time.sleep(2)
            if not f.exists():
                self.log.append({"task": task, "hash": h, "result": "pending, unanswered"})
                return route.fulfill(status=504, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "api_error", "message": "sim: no answer written in time"}}))
        self.log.append({"task": task, "hash": h, "result": "answered"})
        return route.fulfill(status=200, content_type="application/json", body=f.read_text(), headers={"x-model": "sim", "x-replay": "1"})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("scenario")
    ap.add_argument("--wait", type=int, default=1200, help="seconds to hold a pending call open")
    ap.add_argument("--shots", default="/tmp/sim_shots")
    ap.add_argument("--dump", default=None, help="write every request (answered too) here, numbered in order")
    a = ap.parse_args()
    s = load_scenario(a.scenario)
    CASS.mkdir(parents=True, exist_ok=True)
    os.makedirs(a.shots, exist_ok=True)
    init, char = seed_script(s)
    if a.dump: os.makedirs(a.dump, exist_ok=True)
    calls = Calls(a.wait, a.dump)
    refused, missing = [], []

    # The site's own files come from a local server (threaded, so the game's ~600 content files load at speed).
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    host = f"http://127.0.0.1:{srv.server_address[1]}"

    def api(route):
        req = route.request
        u = urlparse(req.url)
        if u.path == "/api/me":
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"family": True, "key": True, "sync": False, "email": "sim@sim.local"}))
        if u.path == "/api/claude":
            return calls.answer(route, req)
        missing.append(u.path)
        return route.fulfill(status=404, content_type="application/json", body="{}")

    def outside(route):
        refused.append(route.request.url[:120])
        return route.abort()

    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        page = b.new_page(viewport={"width": s.get("width", 1264), "height": s.get("height", 900)})
        page.route(lambda url: url.startswith(host + "/api/"), api)
        page.route(lambda url: not url.startswith(host), outside)
        page.add_init_script(init)
        page.clock.set_fixed_time(CLOCK_MS(s) / 1000)   # Date is frozen; timers still run
        page.on("console", lambda m: m.type in ("error", "warning") and "reconcile" not in m.text and print(f"[console.{m.type}] {m.text[:300]}", flush=True))
        page.on("pageerror", lambda e: print(f"[pageerror] {str(e)[:400]}", flush=True))
        page.on("requestfailed", lambda r: print(f"[failed] {r.url[:150]} {r.failure}", flush=True))
        q = f"?run=replay&dice={s['seed']}&mind=0&art=off" + s.get("query", "")
        page.goto(f"{host}/index.html{q}", wait_until="domcontentloaded")
        page.wait_for_timeout(s.get("bootMs", 4000))
        n = 0
        def shot(name):
            nonlocal n; n += 1
            page.screenshot(path=f"{a.shots}/{n:02d}_{name}.png")
        shot("boot")
        for act in s["acts"]:
            kind = act.get("do")
            if kind == "click":
                page.get_by_text(act["text"], exact=act.get("exact", False)).first.click(timeout=act.get("timeout", 15000))
            elif kind == "fill":
                page.locator(act["selector"]).first.fill(act["value"])
            elif kind == "act":
                # The player's own words in the scene's box, sent as a player sends them.
                page.locator("#freeform-input").fill(act["text"])
                page.locator("#freeform-go").click()
            elif kind == "press":
                page.keyboard.press(act["key"])
            elif kind == "wait":
                page.wait_for_timeout(act["ms"])
            elif kind == "waitText":
                page.get_by_text(act["text"]).first.wait_for(timeout=act.get("timeout", (a.wait + 60) * 1000))
            shot(act.get("shot") or kind)
        print(json.dumps({"calls": calls.log, "refused": refused[:20], "missing": missing[:20]}, indent=1))
        b.close()


if __name__ == "__main__":
    main()
