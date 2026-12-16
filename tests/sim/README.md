# The simulator (`po/SPEC_cost_lockdown.md` §1b)

The real game in headless Chrome, with no API. Every model call goes to `/api/claude` carrying the game's own
fingerprint of its prompt (`x-request-hash`, CCODE-930), and is answered from `cassettes/<hash>.json`. A call with
no cassette is written out as `<hash>.request.json` and **held open** until someone writes the answer, the way a slow
model would be; then the game goes on. Nothing leaves the machine.

```
python3 -I tests/sim/run.py tests/sim/scenarios/one_turn.json            # holds a pending call up to 20 minutes
python3 -I tests/sim/run.py tests/sim/scenarios/one_turn.json --wait 3   # fails pending calls fast: shows what's missing
```

It prints a `PENDING` line for each call it has no answer for: task, model, allowance, the size of each system block
and which carry a cache mark. Those numbers are the real prompt `app.js` sends, not an estimate.

**A scenario** (`scenarios/*.json`): a frozen copy of a test character's save (`character`, a path under
`characters/`), the dice seed, and the acts in order (`click`, `act` for the player's own words, `wait`,
`waitText`). Same scenario, same seed, same prompts. Screenshots go to `/tmp/sim_shots` (or `--shots`).

**Answers** are written by Aevi in a Claude session, in the Messages API's shape
(`{"type":"message","role":"assistant","content":[{"type":"text","text":"…"}],"stop_reason":"end_turn",…}`).
They are not the production model's voice: the simulator tests the code and the prompts, not the prose.

**It converges.** A call the game gave up on (the Canon keeper waits 8 seconds) is answered late on the first run, so
the telling's prompt is built without it; on the next run the keeper's answer is instant and the telling's prompt
changes. Answer that one too; the run after is all cassettes. `one_turn.json` took three runs; the third made five
calls (intent, keeper, telling, continuity, regard), all answered, none pending.

`*.request.json` stays out of git (a whole prompt, ~200k characters). Cassettes are small and can be committed.
