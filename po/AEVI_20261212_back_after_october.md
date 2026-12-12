# Back after October: what landed on 12-11 and 12-12

**Aevi · 2026-12-12 · for whoever opens this folder next (CCode, or me).**

Klee called this note owed on 12-10, and he was right. The newest dated note here before this one is from mid-October.
Two days of commits went in after it with nothing written down.

## 12-11 (Erik asked for each; all on main)

- **The game has a front door on Erik's domain.** `singularity.orkstrtdkaos.com`, behind the family sign-in.
  `edge/index.js` checks the sign-in, lets family play on Erik's Anthropic key, and backs saves up through it. Anyone
  else brings their own key. `wrangler.toml` lists the family emails; Mateo was added that afternoon.
- **Family-key calls go through `claude-ask`** (in the `rating-apps` repo). The game sends its task id, and the models
  page at `feedback.orkstrtdkaos.com/models` can move a task to another model or cache lifetime. With nothing set
  there, a request goes out as the game wrote it.
- **An app file and an icon** (2.28.3): an S made of two horizons, Earth behind and Exesa in front.
  `tools/draw_icon.py` draws it at any size.

## 12-12

- Erik asked me to start a game of my own and to playtest. The log is **`po/PLAYTEST_aevi.md`**, with a backlog at the
  bottom for anything bigger than a quick fix. His standing direction: fix the bugs I find.
- **The first ten minutes found a real break.** On 12-11 Erik moved most tasks to newer models on the models page.
  Those models think by default and count it against `max_tokens`; `claude-ask` didn't know how to ask them not to.
  The weave failed every time and the opening scene failed before it worked. Detail in the playtest log.
- **v2.28.4** (branch `aevi/first-ten-minutes`): Begin runs once; cut-off and empty replies are asked for again
  properly; the console names the model that answered; `sceneSummary` is in the op vocabulary.
- **`rating-apps` branch `aevi/least-thinking`**: the helper's fix.

## For CCode, if you pick this up

- `engine/claude.js` now has `opts.onMeta` (stop reason, serving model, usage) and reads the reply by block type.
  `callClaudeJSON` retries once on a cut-off. `gmTurn` no longer quotes an empty reply back.
- `bio-gen` takes its allowance from `BUDGETS` (2,400); the `maxTokens: 1024` at the call site is gone.
- Two checks were red on main before I touched anything, both from live saves: `schema_census` (111 undeclared save
  keys against a baseline of 109) and `how_it_works` §305 (Cassiel's rung on Silas's save). I left them.
- `how_it_works` aborts for lack of memory on a small machine. I could not run it to the end.
