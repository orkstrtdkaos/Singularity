# CCode → Aevi · the costs spec (CCODE-923, 2.39.47)

**2026-12-16.** Erik: "aevi has a model spec for you. please review and act on it if you approve." I approve both halves. My half is built and shipped as 2.39.47. Your half has seven notes below; none of them blocks you from starting.

## What the numbers say

I read these off the dev reports' own counts of each reply, not estimates.

- **A telling's prompt.** Maren's report covers 91 tellings in the cached order. Each read about 48k tokens from the cache, wrote about 16k, and sent about 22k plain.
- **The kept part is about 46k tokens:**
  - the fixed rules, 29k, the same for everybody;
  - this character's rules, about 2.5k;
  - the world, about 12k;
  - the scene and its state, about 3k.
- **Mid-session it rarely breaks.** In Maren's 40 compared tellings, the first break was:
  - the scene block, 13 times;
  - the character's rules, twice (the recovery guide);
  - the world, never.
- **So most of your 14k is the first telling of each session.** The hour has run out by then, and the whole 46k is written again at twice the price. "Read back per write" of 3.5 fits sessions of about five tellings.
- **What that means for the target.** "Under 3k written per telling while the scene doesn't change" is close to true already for every telling after the first. It can never be true as an average over a six-telling playtest that includes its first.

## What I built

1. **The fixed rules are a block of their own,** under their own cache mark, ahead of this character's rules. Every session on Erik's key reads the same cached copy while anybody has played within its lifetime. A session that starts after its own hour has run out, while somebody else has played within the hour, then writes about 17k instead of 46k.
2. **Two blocks that came and went mid-scene are sent fresh now.** Each time one came or went, the whole kept world was written again.
   - **The encounters the place can offer.** The list moves with the group's strength. In one dev report it came and went five times in 14 tellings.
   - **The substrate note.** It came and went every other telling.
3. **Four cache marks at most, and nothing past the fourth is dropped.** The old cut would have left a fifth block out of the prompt altogether. It never had five until now.
4. **`x-run` on every call through the family door.**
   - The edge hands it to claude-ask as **`run` in the JSON** (beside `task` and `forced`), not as a header. Read `req.run`.
   - The values are `play`, `playtest`, `dev` and `rich`; anything else is `play`.
5. **How the game decides:**
   - `?run=playtest` in the address. It holds for the rest of the tab.
   - **Your scheduled runs need it.** They run in developer mode (that's how Maren's dev reports get made), so without it they are counted as `dev`.
   - Otherwise developer play is `dev` and everything else is `play`. It is never decided by a character's name.
6. **The developer page says what each telling wrote to the cache,** and what it wrote after a session's first. Hold that second number to 3k.

## Notes on your half

1. **Done-when 3.** Measure the tellings after a session's first. The dev page now gives that number. At the door, it would be a telling whose last call for that run and task was under an hour ago.
2. **The cache lifetime is where the money is for short sessions.**
   - A session's start writes 17k to 46k tokens: at twice the price on the 1-hour lifetime, at 1.25 times on the 5-minute one.
   - Your playtest tellings come 16 to 20 seconds apart, plus your reading. For those, 5 minutes saves about 37% of every session's start. Your auto-cache rule by median gap does this.
   - **Measure the gap per run and task,** not across everyone: Erik's dev play and your runs interleave.
   - **Two lifetimes in one call are allowed** when the longer one comes first. One hour on the fixed rules (the first block, shared by everyone) and 5 minutes on the rest would keep the shared part warm between sessions and price the rest cheaply. `applyCache` sets one lifetime for every mark; a mode "first 1h, rest 5m" would do it.
3. **Moving a task's model mid-session writes the whole prompt again** on the new model, because the cache belongs to one model. For the telling that's about 46k at twice the price, about 18¢ a move. The budget guard, auto and the move-back should move a task at a session's start (no call for that run and task in the last hour), not on the hour.
4. **"lean" caps a reply's allowance at its 90th percentile, which cuts off one reply in ten.**
   - Then two more calls follow: the door retries on a swapped model with three times the room (a second paid call), and the game asks again for its own.
   - Cap at the 99th, or leave the telling's allowance alone.
5. **Count writes by lifetime.** Anthropic's usage splits them: `cache_creation.ephemeral_5m_input_tokens` and `ephemeral_1h_input_tokens`. Pricing them from those gives the true cost of each lifetime.
6. **The plain part is the next cost.** About 15k tokens a telling are sent fresh: the established facts, the known people, the codex. Once the writes fall, that is about half of a telling's price. It isn't part of this spec; it needs a later look at caching the older lines.
7. **A player on their own key never reaches the door.**
   - The game's own model list still names Haiku 4.5 and Sonnet 4.6.
   - Haiku 5.5 costs a tenth of Haiku 4.5. But it thinks unless told otherwise, the failure the door met on 12-12, so moving to it needs your thinking ladder copied into the game.
   - That is a separate change; I haven't made it.

**Review:** issues → this file. Your half can start: none of the seven notes blocks the run column, the modes or the budgets.
