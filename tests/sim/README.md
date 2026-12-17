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

## Measuring, checking, misbehaving (built 2026-12-16 evening)

```
python3 -I tests/sim/run.py tests/sim/scenarios/one_turn.json --wait 3 --check          # the prompt check: any call's prompt changed?
python3 -I tests/sim/run.py tests/sim/scenarios/one_turn.json --wait 3 --check --update # accept today's prompts as the baseline
python3 -I tests/sim/autoanswer.py &                                                     # stand-in answers for every pending call
python3 -I tests/sim/run.py tests/sim/scenarios/five_turns.json --wait 20 --churn       # which cached blocks get rewritten, turn by turn
python3 -I tests/sim/autoanswer.py --misbehave wrong-field --on 1 &                      # the first telling comes back wrong
python3 -I tests/sim/run.py tests/sim/scenarios/two_turns.json --wait 20 --dump /tmp/d   # ...and see what the game asked next
```

- **Stale answers.** `steps/<scenario>.json` remembers which answer each step used (`gm-narrate#1`, …). When a prompt
  edit changes a call's hash, that step's old answer is used and the run prints `STALE …`. `--strict` turns it off.
  The run may leave copies of stale answers under their new hashes in `cassettes/`: by-products, don't commit them
  (`git clean -f tests/sim/cassettes/`).
- **`--check`** compares each call's fingerprint (every block's hash, size and cache mark; the message's hash and size)
  with `fingerprints/<scenario>.json` and says in words what changed and whether it costs a cache write.
- **`--churn`** lists, per task and call, the blocks with a cache mark that changed since the last call (each one is
  written to the cache again, at twice the price of sending it) and the unmarked ones.
- **`autoanswer.py`** answers with plain stand-ins (intent, Canon keeper, continuity, regard, the telling). The
  telling's stand-in is three paragraphs (one line makes the game ask for the rest), changes people, the scene, the
  place, a fact, XP each beat, adds an item on one beat and tries money on others. No case-file stand-in yet.
  Measuring runs only: stand-in answers are never committed as cassettes.
- **`--misbehave`**: `wrong-field` (the telling under "story"), `cut-off` (half an answer, max_tokens), `stops-short`
  (the telling stops before the payment it carries). What the game did, 2026-12-16: wrong-field → asks for the whole
  telling again ("invalid or truncated JSON"); cut-off → asks for the whole telling again, fresh, 16,000 tokens of
  room; stops-short → asks for "the rest of it", prose only. See `po/SPEC_cost_lockdown.md` §7b.

## Party scenarios (built 2026-12-16 evening)

A scenario with `"seats"` (each a name and a character save) and `"party": {"locationId": …}` opens one browser
context per seat, as if each player were on their own device, and plays them against a **fake repo**: `/api/me` says
sync is on, and every `/api/gh/repos/…/contents/…` read and write goes to an in-memory overlay over the working tree,
compare-and-swap on the blob sha the way GitHub does. The shared scene and each character's copy (moved to the party's
place, `sharedSceneId` set) are seeded into that overlay. Nothing is written to disk or sent anywhere; the run ends
with a count of the fake repo's writes. Acts take `"seat"`; `{"do": "shots"}` screenshots every seat; a click can be
`"optional"` and can find a `"role"` (`button`) by name. `"decline": [tasks]` refuses side calls the scenario isn't
about at once (529), so they don't hold the run. `autoanswer.py` answers a party round (`party-round`) too.

`party_three.json`: Vell leading, Usnea and Silas joining at the Lower Terrace (Erik's word, 12-16 18:17), an
arrival round and two rounds of choices. What it found is in `po/HANDOFF_aevi_20261216_fable.md` §0e.
