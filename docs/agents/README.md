# The agents list

A reference for judging how efficient the game's agents are and what they cover.

- `index.html`: the page. Filters, a coverage grid, and every agent with what it takes in and gives out.
- `../AGENTS.md`: the same list as plain tables.
- `agents.json`: the list as data. Written by `make_data.py`.
- `make_data.py`: **the list itself.** Edit an agent here.
- `template.html`, `build.py`: the page's source and the script that fills it.

To change it, from the repo root: `python3 docs/agents/make_data.py && python3 docs/agents/build.py`

## Where the list came from (2026-12-18, commit c8a18c4db)

Written by hand by Aevi from the code, not generated from it:

- the model table and answer limits in `engine/claude.js` (`MODEL_MAP`, `BUDGETS`);
- every `task:` passed to the model door in `engine/*.js` and `app.js`;
- the opening notes of each agent's module, and the names in `engine/atwork.js`;
- the registry in `docs/ontology.json` (`agents`), for the jobs done by code;
- `po/SPEC_ONE_LIST_20261215.md` §11 to §13 and `po/SPEC_aevi_agent_architecture.md`, for what is ruled and not built.

"Takes in" and "gives out" are from each module's own notes and prompt builders. I did not run each agent and read its real input and output, so a row can be out of step with what a call sends today. Nothing checks this list against the code yet; until something does, it goes stale as agents are added.
