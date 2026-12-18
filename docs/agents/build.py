# Builds docs/agents/index.html (the page) and docs/AGENTS.md (the same list as a table) from docs/agents/agents.json.
# The list itself is written in make_data.py. Run both from the repo root:  python3 docs/agents/make_data.py && python3 docs/agents/build.py
import json, os
here = os.path.dirname(os.path.abspath(__file__)); d = json.load(open(os.path.join(here, "agents.json")))
html = open(os.path.join(here, "template.html")).read().replace("/*DATA*/", json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"))
open(os.path.join(here, "index.html"), "w").write(html)
cell = lambda s: str(s or "").replace("|", "/").replace("\n", " ")
out = ["# The agents: what each takes in and gives out", "", f"Generated from `docs/agents/agents.json` by `docs/agents/build.py`. Read from the code on {d['asOf']} (commit {d['commit']}). The page with filters and the coverage grid is `docs/agents/index.html`.", "",
       "An agent here is a job that reads something and hands something back, whether a model does it or code does. Sizes are the limits written in the code unless a line says \"measured\".", ""]
for s in d["stages"]:
    rows = [a for a in d["agents"] if a["stage"] == s["id"]]
    out += [f"## {s['name']}", "", s["say"], "", "| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |", "|---|---|---|---|---|---|---|---|"]
    for a in rows:
        by = "code" if a["kind"] == "code" else (a["model"] + (f", limit {a['cap']}" if a["cap"] else ""))
        out.append("| " + " | ".join(cell(x) for x in [f"**{a['name']}**" + (f"<br>`{a['task']}`" if a["task"] else ""), by, a["waits"], a["when"], a["takes"], a["gives"] + (f" *{a['note']}*" if a["note"] else ""), a["status"], f"`{a['where']}`"]) + " |")
    out.append("")
open(os.path.join(here, "..", "AGENTS.md"), "w").write("\n".join(out))
print("wrote index.html", len(html), "bytes and AGENTS.md;", len(d["agents"]), "rows")
