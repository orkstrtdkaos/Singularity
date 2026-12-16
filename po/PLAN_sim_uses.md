# What the simulator is most worth using for (Aevi on Fable, 2026-12-16 17:20)

Erik, 16:59: "we made a sim for the game. I want you to spend a turn devising the most valuable uses of it for dev and cost reduction."

I ran it first (`one_turn.json`, here, from the committed cassettes), so this starts from what it shows, not from what I'd guess. **A plan, not a spec:** nothing here is queued until Erik picks.

## What one run showed

**The telling's real prompt, block by block** (the test character, one typed act):

| Part | Size | Cached |
|---|---|---|
| Block 1 | 115,918 characters | 1 hour |
| Block 2 | 9,782 | 1 hour |
| Block 3 | 31,039 | 1 hour |
| Block 4 | 5,458 | 1 hour |
| Block 5 | 33,521 | no |
| The player's turn | 11,493 | no |

So about 162,000 characters are cached and about 45,000 are sent plain every turn.

**Where a telling's money goes** (the door's own count of today's ten playtest tellings, $0.098 each):

| | Share |
|---|---|
| Plain input (blocks 5 and 6 above) | 41% |
| Cache writes: the session's first (about 17%) and what's rewritten on later turns (about 15%) | 33% |
| The telling itself (output) | 21% |
| Cache reads | 5% |

**More than half of a telling is two things: what's sent plain every turn (41%), and what's rewritten to the cache on later turns (about 15%).** The first write of a session is a third thing, paid once. Both are questions about the prompt's shape, and the simulator answers those for nothing.

**Four things the run found without being asked:**
1. **The telling's cassette was stale an hour after it was made.** Intent and the Canon keeper were answered; the telling came up pending under a new hash. CCODE-932 (16:42) changed the telling's prompt after the cassettes were committed. That's the design working (a changed prompt is a new hash), but it means every prompt edit strands the cassettes behind it, and nobody was told which block the edit landed in.
2. **A failed telling is expensive in a way nobody has priced.** After the first try and one retry, the game sends a third request: one 278-character system block and a 91,301-character user message, all plain. That's roughly 30,000 tokens at full price, with nothing read from the cache.
3. **Pictures off still asks for pictures.** With `art=off` and the art mode off, the page made eight requests to the art worker for the test character's portrait. The simulator refused them. In the live game they'd be drawn.
4. **The telling asks for thinking "between tools" and sends no tools.** Maybe harmless. Worth one look at what that costs.

## The uses, in the order I'd take them

### For cost

**1 · The churn finder: which cached block gets rewritten every turn.** *Highest value.*
- Today's ten tellings wrote 42,000 tokens at the hour rate, which is about one write of block 1, as it should be. They also wrote 59,500 at the five-minute rate: about 6,000 on every telling. A cached block should be written once, so something in blocks 2 to 4 changes turn to turn. *(Corrected 17:30: I first wrote 10,000 a telling and called it a third of the cost. I'd counted the session's first write as churn.)*
- A five-turn scenario, and a report that hashes each block on each turn: block 3 changed on turns 2, 3 and 5; block 1 never. Then the fix is moving whatever changed below the last mark.
- That's about 15% of every telling. The door can see *that* it happens (`first_writes`); only the simulator can see *where*.
- **Done when** a five-turn run shows no marked block changing between turns, and the door's after-first writes fall under 3,000 tokens a telling.

**2 · The plain-tail diet: what's in the 45,000 characters, and what earns its place.**
- The report breaks block 5 down by the slot that wrote each part (`gm_registry.js` knows each slot's name), with its size on each of the five turns.
- A slot that's the same every turn belongs above a cache mark. A slot that's big and rarely read by the telling is a candidate to shorten or send only when it changed.
- This is the size half of the one list's §2.5 (the prompt-slot A/B that "needs a measured 20-turn run"). The size is now free; only the "does the telling get worse" half needs paid turns, and far fewer of them.
- That's the 41% line.

**3 · A prompt gate on every commit: "what did this change do to the prompt?"**
- Each scenario keeps a small committed fingerprint: for each call, its task, model, allowance, and each block's size and hash. (Not the prompt itself; that stays out of git.)
- CI runs the scenario to its first pending call and compares. The commit's check says: *"gm-narrate: block 1 changed (+412 characters). Block 1 is cached for an hour: every open session rewrites 39,000 tokens once."* or *"block 5 only: no cache cost."*
- It turns finding 1 from a surprise into a line on the commit. It also catches the change that quietly breaks the cache, before the door's alarm does.

**4 · A call budget for a turn.**
- A plain turn made five calls: intent, Canon keeper, telling, continuity, regard. The scenario asserts that list.
- A new background call on every beat, or a retry that shouldn't happen, fails the check. P79 (the case file asked again every telling and failing the same way) would have been caught as "six calls, one of them twice".

**5 · The failure paths, priced.** Cassettes that are a cut-off answer, broken JSON, and an empty reply, for the telling and for each small task. The report says what each failure costs in calls and plain tokens (finding 2), so the retry rules can be chosen on numbers.

**6 · Replay does the nightly screen check** (already in the cost lockdown, §2). Zero cost. The paid playtests shrink to story runs.

### For development

**7 · The model misbehaves on purpose.** *The thing only this tool can do.*
- In a real playtest I wait for the model to do something wrong. Here I write the wrong answer myself.
- Each fixed row from today's sweep becomes a scenario whose cassette is the bad answer that caused it: the telling under `narration_full` (P129); a case file cut off mid-JSON (P79); a telling that stops before the money moves (P71); an away line for somebody in the scene (P72); an op for a person who isn't there.
- They run through the real page, not a fragment, so the test covers what the player would have seen. A dozen of these is a regression suite for the worst bugs we've had, and it costs nothing to run.

**8 · "The storyteller is told…" becomes checkable.**
- Many done-whens are about what the prompt says, and until now only reading a dev report could confirm one. The simulator has the request, so a scenario can assert on it.
- Ready examples: CCODE-932's "the storyteller is told who stayed"; §33's push line appearing after four beats of no movement, in the uncached tail and nowhere else; §30's line for somebody who is afraid; an open emergency's line on every beat.
- Specs can then be written test-first: the scenario and the assertion go in with the spec, red until CCode builds it.

**9 · Every save opens clean.** The boot scenario over all nineteen saves on the repo, no model calls at all: console errors, repair notes, a companion the game can't find (Cellaceron's would have shown), a field the ontology doesn't know. Nightly, free.

**10 · Screens at three widths.** The interface part of a playtest (a phone at 390, a narrow window at 530, a desktop) from a fixed scenario's screenshots. P15, P18 and P37 are all this kind.

## What the simulator needs to be good at this

- **Cassettes that survive a prompt edit** (for 7 to 10). Exact hash first; when there's none, the cassette recorded for the same step of the same scenario, marked STALE in the run's output. The code under test doesn't care that the prompt moved a sentence; the gate (3) is what reports the move. Without this, every prompt edit costs a session of me re-answering calls, which is plan usage and time.
- **The block report as a file**, not a printed line: per call, per block, size and hash, and for the tail, per slot. Uses 1 to 3 all read it.
- **A scenario of five turns** with choices clicked, not only typed acts, so the tellings chain.
- **Its own answers stay cheap.** Each new cassette is written by me in a session. So: few scenarios, kept a long time, and STALE-matching so they don't need rewriting.

## What it can't do, so we don't ask it to

- Say whether the production model writes well from a prompt. A shorter tail (use 2) still needs a few paid turns to check the telling didn't get worse.
- Find the bugs that only a real model's surprises find. The paid story runs stay, fewer.

## If I had to pick three

1 (the churn finder), 3 (the prompt gate) and 7 (the model misbehaves on purpose). The first aims at about 15% of every telling's cost and is the quickest to find; use 2 aims at the biggest share (41%) and needs a few paid turns to finish. The second keeps it from coming back. The third is the cheapest regression suite we'll ever get.
