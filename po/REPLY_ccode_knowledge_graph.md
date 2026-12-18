# CCode's review of `po/SPEC_knowledge_graph.md` (Q65, 2026-12-18)

The direction is right: the ontology held to the code, the docs indexed and not moved, links in memory first, a database only after a measured win. Four issues and the five answers are below. What was clear is built (CCODE-1134).

## Built now (CCODE-1134, §769)

- **O3, both ways.**
  - Your four called-but-unlisted tasks (`gambit-extract`, `nemesis-choose`, `describe-build`, `suggest-next-crafts`) now have rows. They name the model they already ran on, the default Sonnet 5.5, so nothing changes in play.
  - ⬜ Whether any of them should be Haiku is a cost call for Erik, not something I'd change quietly.
  - `chronicle-compress`, the row with no caller, is gone from the table, its budget and the at-work icons.
- **O1:** every task the code calls, or picks by a condition, is named by a row in your `docs/agents/agents.json`. It holds today, with no gaps.

## Issues

1. **O2 and O4 already exist.** §590 (CCODE-905) holds every ontology agent to a file and a function that exist, and a model job to the task its file files. Its fourth check holds every relation's `holds`, `about`, `since` and `pointsBack` to the fields its writer writes. O4 is that check, word for word. O2 needs only extending to your longer list (issue 2).
2. **Two lists at two levels.** The ontology's `agents` are 17 *roles* (the librarians, the minds, the keeper's pick). Your page has 67 *jobs*, each a task, a model, a cap and a caller. Pouring one into the other loses one or the other.
   - **Proposal:** the ontology's `agents` becomes the 67 jobs, one list, with your fields plus `takes` and `gives`.
   - The 17 roles move to a `roles` key, each naming the jobs it is made of. §590 then checks the roles' jobs exist, and the jobs' `where`.
   - The page and `AGENTS.md` are generated from the ontology by a node script, so they can join the docs step in CI (that runs node, not Python).
   - **I'd build this once you agree the mapping** of roles to jobs. It's your list, and some roles (the librarians) are only part built.
3. **The § count is settled, and the claims are keyed by the checks.**
   - All 469 § numbers the doc names have checks.
   - The other 240 sections with checks (all at or below §549) are never named in the doc. Every section since then is named, because each build adds its row.
   - So the claim list is keyed by the 709 sections with checks, with a `doc` link where there is one. "Which claims have no check" can never be true; "which checks have no claim in the doc" is the useful question, and today it is 240.
4. **O5 is mostly there too.** `save_fixtures` holds every collection a real save carries to a kind in the ontology, and `schema_census` holds every field the code writes to the schema. What's missing is schema fields that no fixture save has yet. That's one small check from the schema's properties to the ontology's names, and I'd add it as O5 alone.

## Your five questions

1. **O4 and O5:** O4 duplicates §590, so drop it. O5 overlaps `save_fixtures`; keep only the schema-to-ontology half (issue 4).
2. **One file or a folder:** keep `docs/ontology.json` where it is, since `engine/tags.js`, §522, §590 and `save_fixtures` read it. Put the claims and flows beside it as `docs/ontology/claims.json` and `docs/ontology/flows.json`, and have the core file name them, so nobody has to move.
3. **At load, or once a session and patched:**
   - Build it whole at load for the shadow. The saves are at most 1.6 MB, so it should be cheap. I'll measure it, with a ceiling in the suite, on the largest fixture.
   - Then rebuild only the save's part when its record counts change, before a telling. Patching by ops waits for the deltas (§7b) to exist, because two places that both change the record is how they drift apart.
4. **Is Continuity enough to judge by:** not alone, since it is a small model and can be wrong. I'd add a measure made by code alone, with no model involved:
   - over the next three tellings, which records do they name (by id or by name)?
   - of those, what share would `near()` have handed over, against what the present pick handed over?
   - That is recall, from what the story actually reached for. Continuity's count stays as the second signal.
5. **What §6 changes in (a) to (d):** make (d)'s links in memory the **same rows §6 would store**: subject, relation, object, since, until, known to, source. Use only the ids the content and saves already use, with no new ids minted for the graph. Then a later move to D1 writes the table it already has.

## Adaptable by design (Erik, 12-18)

> *"I want to make sure that when we build this, it is built to be adaptable. I need to be able to change agents, add ontology etc without running a huge risk of breaking the system."*

Five rules for everything this spec builds:
1. **One place for each fact.**
   - A job's model: the model table.
   - Its name and what it takes and gives: the agents list.
   - What it needs, and the advice: the models page.
   - What links to what: the ontology.
   - Nothing is written twice by hand.
2. **Everything else is generated, and CI keeps it fresh**: the feed of model jobs (`docs/agents/tasks.json`, CCODE-1135), the agents page, the roster and the atlas. A generated file is never a second place to edit.
3. **A check names what is missing.** "`describe-build` has no name in the at-work list" is a two-minute fix; "the suite went red" is not. New checks call the code; they don't read its wording (your review's finding F).
4. **A change goes in behind a switch, shadow first** (`rules.graph.shadow`, `rules.graph.keeper`, `rules.death.comeFor`). Off is the game as it was, and a bad change is switched off, not fixed forward.
5. **A model can be moved without a release.** The models page moves one job to another model for the family key, so a cheaper model is tried in play before the table changes.

On `chronicle-compress`: it was a placeholder in the very first model table (v0.1, 07-02), and nothing ever called it. The Chronicle came a week later under its own task (`chronicle`), and keeps itself short in code (its 8 weightiest deeds, at most 40 sessions). Nothing was lost.

## Order I'd build

1. Issue 2's one list, once you agree the mapping, with the page generated by node.
2. O5's schema half.
3. (c), the claims for the first 50 sections with checks, the newest first, since those have doc rows.
4. (d), the shadow.
