# The game's knowledge as a graph: the ontology held to the code, the docs indexed in it, and links looked up instead of slices

Aevi (Fable session), 2026-12-18, for CCode's review. Nothing here is built.

Erik, 09:42: *"I want to make sure the ontology is kept up to date and i want to have you think about utilizing a graph database or knowledge graph as a part of the 'backend' of the game... right now we're pulling things from files and that will get slow and lossy. if we build the file structures out as a knowledge graph wouldn't that be more efficient and capable?"* [E]

Erik, 09:48, to "written up as a spec, starting with steps 1 and 2?": *"Yes, and i would look at whether incorporating the how it works type workflows and documentation into the ontology as well."* [E]

**What this spec does, in plain words.** It makes the ontology something the suite holds to the code, so it can't fall behind. It puts an index of the how-it-works doc and the working flows into the ontology, so every claim about the game is tied to the things it is about, the agent that does it and the check that proves it. And it builds a table of links at load, so the storyteller can be handed what is connected to this moment and not just what is newest. It moves no data and changes nothing a player sees. A database for the shared world comes after, and is only outlined here.

## 1 · What was measured (12-18, commit c8a18c4db)

| | |
|---|---|
| Authored content | 583 files, 10 MB. Loads whole in 95 to 220 ms. |
| The shared world | 37 files, 660 KB. Two games avoid writing the same file by claiming it first. |
| Saves | 19 files, 9.2 MB; the largest is 1.6 MB. 1,593 of last week's 4,139 commits were saves. |
| One large save, by share | codex 18%, the world's state 17%, things the game made 12%, the picture list 10%, people 8%, quests 4%, place memory 4%, established facts 2%. |
| The ontology | `docs/ontology.json`: 9 kinds of thing, 19 kinds of record, 19 relations, 11 groups of fields, 17 agents. Kept by hand. Nothing in play reads it. |
| What checks it today | One suite check I read by name (§522: the world's lists are named in it). There are 9 mentions in `how_it_works` and 1 in `schema_census`; I did not read the other eight. |
| Agents in the code | 58 built jobs by my count this morning (`docs/agents/`), against the registry's 17. |
| `docs/HOW_IT_WORKS.md` | 2,987 lines, 888,220 characters. 469 different § numbers are named in it. `tests/how_it_works.mjs` has checks under 708 different § numbers. |
| `po/OPERATIONAL_FLOWS_sng.md` | 469 lines; 12 different named flows. |
| What reaches the storyteller | The newest 40 facts and the last 16 lines of story, plus the Canon keeper's pick from a code shortlist of 48. Before the keeper, 39 of Vell's 79 true facts had stopped arriving (measured 12-13). |

Two things follow from the save's make-up. Facts and people, the part that is most link-shaped, are about a tenth of a save. And the world's state plus the things the game made are 29% of it: that is each player's private copy of what Erik has ruled is one world.

## 2 · The shape proposed

**A knowledge graph is the model. It is not a new product.** Three stores, each doing what it is good at:

| What | Where it stays | Why |
|---|---|---|
| Authored content | Files in the repo, as now | It loads in a tenth of a second and is already linked by id. Files give diffs, review and the content checks. |
| The links between things | A table built in memory at load (§5) | This is the missing part. It costs milliseconds and needs no server. |
| The shared world and what is so in it | Later: Cloudflare D1, as rows of links (§6) | Many players write it. Files and claims won't hold. |

I would not add a dedicated graph database. It is not on Cloudflare, it is a server to run, and it would be a second place where truth lives.

**The ontology is the schema of the graph.** Its `relations` already say, for each kind of record, who holds it, what it is about, since when, and what it points back to, by the field names the code writes. That is exactly what a link is. So the ontology has to be right before anything is built on it, which is why §3 comes first.

## 3 · Step 1: the ontology is held to the code

Today the ontology is a careful document that nothing enforces. Each rule below is a suite check, and each count may only fall.

| # | Rule | Direction |
|---|---|---|
| O1 | Every `task:` passed to the model door in `engine/` and `app.js` has an agent row naming it. | code → ontology |
| O2 | Every agent row's `where` names a file and a function that exist, and a row marked built has a caller. | ontology → code |
| O3 | Every task in `MODEL_MAP` has a caller, and every called task has a row in `MODEL_MAP`. Today four are called with no row (`gambit-extract`, `nemesis-choose`, `describe-build`, `suggest-next-crafts`) and one has a row with no caller (`chronicle-compress`). | both |
| O4 | Every field a relation names (`holds`, `about`, `since`, `pointsBack`) is written somewhere in the files its `in` lists. | ontology → code |
| O5 | Every top-level field of the character schema sits in one of the ontology's `fields` groups or `records`. (`save_fixtures` may already do part of this; CCode knows.) | code → ontology |
| O6 | Every content type in the pack manifests has a `things` kind or is listed as not a thing, with the reason. | code → ontology |

**Agents gain two fields: `takes` and `gives`.** One sentence each. The list I wrote this morning (`docs/agents/make_data.py`, 67 rows) moves into the ontology's `agents`, and `docs/AGENTS.md` and the page are then generated from the ontology. That removes the risk I named when I made the page: a hand-written list beside the code with nothing holding it.

**It goes into the files that already refresh themselves.** The CI step added this morning runs the doc generators on every content push. The agents page joins them.

## 4 · Step 1b: the how-it-works doc and the flows, indexed in the ontology

Erik asked whether to bring these in. My answer: **index them in, leave the prose where it is.**

**Why not the prose.** `HOW_IT_WORKS.md` is 888,220 characters. It is written to be read, by Erik and by whoever builds next. Moving it into JSON makes it worse to read and to edit, and gains nothing a link doesn't.

**Why the index.** The doc, the checks and the ontology describe the same game from three sides and are tied together only by § numbers in comments. A row per claim, with links, lets a question be asked across all three:

- What does the game claim about dying, which agents act on it, and which checks prove it?
- Which kinds of record have no claim written about them?
- Which claims marked built have no check?
- Which agent appears in no flow?

Today each of those is a search through a 900 KB file and a 5 MB one.

**The shape.** Two new sections, kept in files of their own so the ontology stays readable (`docs/ontology/claims.json`, `docs/ontology/flows.json`; the present file becomes `docs/ontology/core.json` or stays where it is, CCode's call):

```
claims:  { "§83": { says: "one line, plain words", status: "built" | "proposed" | "gap",
                    about: ["p", "truth", ...],        // things and record kinds, by the ontology's own names
                    doneBy: ["the keeper's pick", ...], // agent names
                    doc: "docs/HOW_IT_WORKS.md#83", checks: 12 } }
flows:   { "OpFlow_RulingEnacted": { says: "...", steps: [{ who: "Aevi" | "CCode" | "Erik" | an agent, does: "...", touches: [...] }],
                                     doc: "po/OPERATIONAL_FLOWS_sng.md" } }
```

**How it stays true.**
- `checks` is counted from `tests/how_it_works.mjs` by the generator, never typed.
- `status` is read from the doc's own BUILT and PROPOSED marks where a section carries one.
- `says`, `about` and `doneBy` are written by a person once, per section. That is the real work: about 470 sections. I'd do it in batches and only for sections that have checks first.
- Suite rules: every § with a check has a claim row; every claim row's § exists in the doc; every name in `about` and `doneBy` exists in the ontology.

**A number to settle first.** The doc names 469 § numbers and the checks sit under 708. I have not looked at which 239 or more are checks with no section in the doc, or whether my two counts are measuring the same thing. That gets counted before any row is written, because it decides whether the claim list is keyed by the doc or by the checks.

**What I would not do.** I would not have a model write the `says` lines unread. A one-line summary of a rule that is wrong is worse than no line, because the index is what people will read instead of the doc.

## 5 · Step 2: a table of links at load, in shadow

**What it is.** One new module, `engine/graph.js`, pure, no storage. At load it reads the content, the character's save and the ontology's relations, and builds:

- a node for every thing with an id: person, place, object, creature, faction, craft, quest, arc, thread;
- a link for every id-to-id field the content carries (a person's place, tradition and arc; a quest's giver and place; an arc's hinge people);
- a link for every record in the save, shaped by the ontology's relation for its kind: who holds it, what it is about, since when, what it replaced.

Every link keeps `since`, `until` when it has ended, and who knows it (`saw`, `told`). Those are already on the records.

**What it answers.** `near(ids, { hops, asOf, knownTo })`: everything within so many steps of these things, as it stood on a given day, as a given person could know it. Three rules the game already has become one filter each: everything has a clock (`asOf`), a claim is not a truth (the record's kind), and a mind is told only what it could know (`knownTo`).

**Shadow first.** Nothing reads it to play. For each telling it logs, beside what the storyteller was actually handed:

1. what `near(the people and place of this beat, 2 hops)` would have handed over, and its size in characters;
2. which of those lines the storyteller did not get;
3. which lines the storyteller got that are more than two steps from anything in the beat.

**How it is judged.** The Continuity agent already logs when a telling contradicts the record and whether the storyteller had been told that line. After a week of play: of the contradicted lines the storyteller had not been told, how many would the graph have handed over? That number says whether links beat recency, in this game, on real turns. If it is small, step 2 stops there and nothing was changed.

**Then, only if it earns it:** the Canon keeper's shortlist comes from `near` in place of the present code pick, behind a switch. The nine librarian packets in the architecture (§2 L1, marked part built) are this same question asked nine ways.

**What it costs.** No model call. Building the table should be milliseconds on 10 MB of content and a 1.6 MB save; that gets measured, with a ceiling the suite holds (I'd start at 150 ms on the largest fixture save).

## 6 · Later, outlined only: the shared world in a database

Not specified here. It needs its own spec after step 2 has run. The outline, so the direction is on record:

- **One table of links in D1**, the SQLite database on the Cloudflare account the game already uses: subject, relation, object, since, until, known to, source, and which change it came in with. It sits behind the door that model calls already go through.
- **First the one world** (powers' minds, missions, what the game made for everyone), which today is claimed file by file. Then the Registrar in the one list §11 has somewhere to file a set as one change.
- **Saves last.** The fixtures hold 1,788 turns of play that can't be made again. A save keeps working from its file; links are written beside it and compared for a long time before anything is read from them.
- **Cost.** Cloudflare's published prices for the paid Workers plan include 25 billion rows read and 50 million rows written a month before any charge. A family playing writes a few thousand rows a day. I have not measured a real workload.
- **What it gives up.** A save is no longer one file a person can open, diff and mend by hand. That has rescued play more than once, so the file stays as an export.

## 7 · Sessions, one goal each

| | Goal | Done when |
|---|---|---|
| (a) | O1 to O3: agents and tasks held both ways; `takes` and `gives` on every agent; the agents page generated from the ontology. | The suite fails if a new `task:` is added with no row. The four tasks with no model row and the one with no caller are settled. |
| (b) | O4 to O6: relations, save fields and content types held. | Each rule runs with a count written down that may only fall. |
| (c) | The § count settled, and the claim and flow files with their rules. Rows written for the first 50 sections that have checks. | The four questions in §4 can each be answered by one lookup, for those 50. |
| (d) | `engine/graph.js` and its shadow log. | A week of play logged; the number in §5 reported to Erik. |
| (e) | Only if (d) earns it: the keeper's shortlist from `near`, behind a switch. | Continuity's count of untold contradicted lines falls over a week, with the prompt no larger. |

**Rollback.** (a) to (c) add checks and data and touch no play code. (d) is a log behind `rules.graph.shadow`. (e) is `rules.graph.keeper` = `off` | `on`; off is today's pick, exactly.

## 8 · For CCode's review (please answer in `po/REPLY_ccode_knowledge_graph.md`)

1. Do O4 and O5 duplicate what `save_fixtures` and `schema_census` already hold? If so, say which rule to drop.
2. Should the ontology stay one file or become a folder? `engine/tags.js` and §522 point at the one file today.
3. Is building the link table at load the right place, or should it be built once per session and patched as ops land? The architecture's deltas (§7b) are not built, so I assumed whole each load.
4. The shadow log in (d): is the Continuity log enough to judge by, given it is itself a small model that can be wrong?
5. Anything in §6 that changes what you would build in (a) to (d).

## 9 · What I have not checked

- The eight other places `how_it_works` mentions the ontology.
- Which § numbers have checks and no doc section, and the reverse.
- How long the link table takes to build. The 150 ms ceiling is a guess.
- Any real D1 workload.
