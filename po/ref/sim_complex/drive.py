"""A driver for trying the game's complex paths: the real game in headless Chrome, every model call answered in-process by a script.
Reuses tests/sim/run.py's seeding and tests/sim/autoanswer.py's stand-ins. Writes nothing into the repo."""
import sys, json, functools, threading, os, time, importlib.util
from pathlib import Path
from urllib.parse import urlparse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[3]
def _load(name, p):
    spec = importlib.util.spec_from_file_location(name, p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
run = _load("simrun", ROOT / "tests/sim/run.py"); auto = _load("simauto", ROOT / "tests/sim/autoanswer.py")

class Sim:
    def __init__(self, character, script, mind=0, overrides=None, shots="/tmp/sim_complex/shots", dump="/tmp/sim_complex/dump", decline=("codex-summarise",)):
        self.s = {"character": character, "seed": "7", "clock": "2026-12-16T22:00:00Z", "acts": [], "mind": mind}
        self.script, self.calls, self.seen, self.decline = script, [], {}, set(decline)
        self.shots, self.dump, self.n = shots, dump, 0
        os.makedirs(shots, exist_ok=True); os.makedirs(dump, exist_ok=True)
        for f in Path(dump).glob("*.json"): f.unlink()
        self.errors = []
        self.overrides = overrides or {}   # {a path's ending: a function(json) -> json}: serve one content file changed, to set a dial for a test (say so in the write-up)
    def _api(self, route):
        req = route.request; u = urlparse(req.url)
        if u.path == "/api/me": return route.fulfill(status=200, content_type="application/json", body=json.dumps({"family": True, "key": True, "sync": False, "email": "sim@sim.local"}))
        if u.path != "/api/claude": return route.fulfill(status=404, content_type="application/json", body="{}")
        task = req.headers.get("x-task") or "?"; body = json.loads(req.post_data or "{}"); raw = body.get("raw", body)
        self.seen[task] = self.seen.get(task, 0) + 1; n = self.seen[task]
        sysb = raw.get("system") or []; sysb = [{"text": sysb}] if isinstance(sysb, str) else sysb
        rec = {"step": f"{task}#{n}", "model": (raw.get("model") or "").replace("claude-", ""), "max": raw.get("max_tokens"), "chars": len(json.dumps(raw))}
        (Path(self.dump) / f"{len(self.calls)+1:03d}_{task}.json").write_text(json.dumps(raw, indent=1))
        if task in self.decline:
            rec["result"] = "declined"; self.calls.append(rec)
            return route.fulfill(status=529, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "overloaded_error", "message": "sim: declined"}}))
        try: ans = self.script(task, n, raw)
        except Exception as e: ans = None; rec["scriptError"] = str(e)[:200]
        how = "scripted"
        if ans is None:
            how = "stand-in"
            try: ans = auto.answer({"task": task, "request": raw}, n)
            except Exception as e: ans = None; rec["autoError"] = str(e)[:200]
        if ans is None:
            rec["result"] = "NO ANSWER (529)"; self.calls.append(rec)
            return route.fulfill(status=529, content_type="application/json", body=json.dumps({"type": "error", "error": {"type": "overloaded_error", "message": "sim: nobody answers this task"}}))
        rec["result"] = how; self.calls.append(rec)
        text = ans if isinstance(ans, str) else json.dumps(ans)
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(auto.msg(text, raw.get("model"))), headers={"x-model": "sim", "x-replay": "1"})
    def __enter__(self):
        class Quiet(SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        self.srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.host = f"http://127.0.0.1:{self.srv.server_address[1]}"
        init, self.char = run.seed_script(self.s)
        self.pw = sync_playwright().start(); self.b = self.pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = self.b.new_context(viewport={"width": 1264, "height": 900}); self.page = p = ctx.new_page()
        p.route(lambda url: url.startswith(self.host + "/api/"), self._api); p.route(lambda url: not url.startswith(self.host), lambda r: r.abort())
        for tail, change in self.overrides.items():
            def serve(route, tail=tail, change=change):
                f = ROOT / urlparse(route.request.url).path.lstrip("/"); route.fulfill(status=200, content_type="application/json", body=json.dumps(change(json.loads(f.read_text()))))
            p.route(lambda url, tail=tail: url.startswith(self.host) and url.split("?")[0].endswith(tail), serve)
        p.add_init_script(init); p.clock.set_fixed_time(run.CLOCK_MS(self.s) / 1000)
        p.on("console", lambda m: m.type == "error" and "reconcile" not in m.text and "ERR_FAILED" not in m.text and self.errors.append("console: " + m.text[:260]))
        p.on("pageerror", lambda e: self.errors.append("PAGE ERROR: " + str(e)[:400]))
        p.goto(f"{self.host}/index.html?run=replay&dice=7&mind={self.s['mind']}&art=off", wait_until="domcontentloaded"); p.wait_for_timeout(12000)
        return self
    def __exit__(self, *a):
        try: self.b.close(); self.pw.stop()
        except Exception: pass
        self.srv.shutdown()
    def shot(self, name):
        self.n += 1; self.page.screenshot(path=f"{self.shots}/{self.n:02d}_{name}.png"); return f"{self.shots}/{self.n:02d}_{name}.png"
    def click(self, text, exact=False, role=None, optional=False, timeout=12000):
        try:
            loc = self.page.get_by_role(role, name=text, exact=exact) if role else self.page.get_by_text(text, exact=exact)
            loc.first.click(timeout=4000 if optional else timeout); return True
        except Exception as e:
            if not optional: raise
            return False
    def enter(self, who="Aevi"):
        self.click("Dismiss", optional=True); self.click(who, exact=True); self.click("Play", exact=True); self.page.wait_for_timeout(4000); self.click("Later", role="button", exact=True, optional=True)
    def idle(self, ms=1500, quiet=2500, limit=90000):
        """Wait until no model call has started for `quiet` ms."""
        t0 = time.time(); last = len(self.calls); mark = time.time(); self.page.wait_for_timeout(ms)
        while (time.time() - t0) * 1000 < limit:
            if len(self.calls) != last: last = len(self.calls); mark = time.time()
            if (time.time() - mark) * 1000 > quiet: return
            self.page.wait_for_timeout(400)
    def act(self, text):
        self.page.locator("#freeform-input").fill(text); self.page.locator("#freeform-go").click(); self.idle()
    def save(self):
        return json.loads(self.page.evaluate("id => localStorage.getItem('singularity.character.' + id)", self.char["id"]) or "{}")
    def text(self, sel="#app"):
        return self.page.locator(sel).inner_text()
    def buttons(self):
        return self.page.evaluate("[...document.querySelectorAll('#app button, #help-pop button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim().replace(/\\s+/g,' ').slice(0,70)).filter(Boolean)")
    def since(self, k):
        return [f"{c['step']} [{c['model']}, max {c['max']}, {c['chars']:,} chars] {c['result']}" + (f" !{c.get('scriptError') or c.get('autoError')}" if c.get('scriptError') or c.get('autoError') else "") for c in self.calls[k:]]
