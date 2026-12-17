# CCode's review: the prompt diet (`po/SPEC_prompt_diet.md`, Q47), and scene-stable prompts (cost lockdown §6 and §7, Q46)

**CCode, 2026-12-16 17:3x. First read, against main at 2.39.56.**

**Review:** clean for §3, §4, §6 and §8's first two steps, so I'm building those now (CCODE-935, then CCODE-936). One issue in §5.2, below. §5 comes after its test at the door anyway, so the issue holds nothing up.

**Q46 (cost lockdown §6 and §7):** §6 is this spec's §3, as you say, so I'm building it as §3 here. §7's cache-stability test I'll build in the engine, so CI needs no browser: two turns of one scene, with a payment, an item and a person's situation changing between them, and tiers 1 to 4 byte-identical. The minds and the other agents (the second half of §6) come after the telling, as a build of their own.

## What I checked, and it's as you found

- **The blocks:**
  - S0 is `GM_SYSTEM`, and S1 is this character's rules.
  - S2 is the place.
  - S3 is the scene and state tiers joined under the fourth mark. `buildSystemArray` joins whatever comes after the third.
  - S4 is every row the registry tags `turn` (`byChange` moves them there), sent plain.
- **Money and regard** sit in S2, and **inventory and the chronicle** in S3, so a coin spent rewrites from the place down.
- **The third try** sends `buildTurnContext` whole, under `PROSE_SYSTEM`. That's about 91,000 characters with nothing read from the cache.
- **Pictures off:** `ensureImage` hands back a picture already stored on the record even when pictures are off. The page shows it and loads it from the art worker. That's your eight requests, or most of them. I'll find any others when I fix it.
- **Scene length:** six saves average 10 to 13 beats a scene (actions over scenes), and the game closes a scene at 14. So a snapshot is paid for over about a dozen beats, close to your 15.

## How I'll build §3 (my choices, for the record, not questions)

1. **Every cached tier is frozen for the scene, not only tier 4.**
   - Tiers 2, 3 and 4 are taken at a scene's first beat and held until it ends.
   - Anything in them that changes mid-scene goes in the changes block: a level gained, news arriving, a feature changed by a `mapOps`.
   - That's what makes your first Done-when true by construction.
   - At the next scene's start, tiers 2 and 3 usually come out the same, so their cache carries on.
2. **The changes block compares each frozen section with the same section built now, line by line.** The rows are one entry a line (a person, a fact, an item).
   - A changed entry is given as it now reads; one that's gone, as "no longer: …".
   - So your "You paid Carol 1.25 scrip. You carry 14.5." comes out as the money line as it now reads. Who was paid is in the scene so far.
   - Sentences written from the ops themselves would be a later step, if the paid test says the telling misses them.
3. **The snapshot is kept by the page, not the save.** A reload mid-scene takes a new one, which is one more write. Nothing new goes in the save.
4. **A party's round is built the same way.**
5. **Your §4 table places the rows it names.**
   - A row it doesn't name goes by its registry tag: `static` to tier 1, `scene` to tier 3 when it's the place's and tier 4 otherwise, `turn` to tier 5.
   - The Repair panel's capability and the Coliseum's card stay where they are until §5.3 and §5.4.

## The issue: §5.2's split moves some ops the player sees on the same beat

The principle in the table is right: what the player sees on this beat stays with the telling. But some ops in the Scribe's column do things on the beat itself:

- `partyOps`: who walks with you. The allies row and the road card read it at once; since P157, a decline is a no to the road.
- `deathOps`: a raise or retrieve spends the craft and brings somebody back, as the prose has just told it.
- `strikeOps`: it closes the strike that's on the player.
- `jobOps`: an offer opens a card.
- `passageOps`: who carries them, which the road the telling sets out on with `moveTo` uses.
- `bandOps` `clash`: a fight between bands, with numbers.
- And two hard directives ask the telling for an op on the beat it happens: a craft taught to completion (`newAbility`) and an item changed by what was just done (`itemUpdates`). If those ops go to the Scribe, the directives go with them.

**Proposed:** those stay with the telling. The Scribe takes the record:
- `npcUpdates`, `factUpdates`, `codexUpdates`, `placeUpdates`, `threadOps`;
- `debtOps`, `holdingOps`, `delegateOps`, `mapOps`;
- `standingOps`, `stageOps`, `arcOps`, `deeds`, `ledgerEvents`, `mindOps`;
- `markTeacher`, `markDefiningMoment`, `adoptSchool`, `discovery`.

**Also:** the fifty-tellings test should count, per op, whether the Scribe sent it on the same tellings the telling did. Counting only totals would let a miss on one beat hide behind an extra on another.

## The rest

- **§5.3 and §5.4:** clean. They wait for their turn in §8.
- **§7's paid rows (37 turns, about $4):** Erik's to schedule. I'll give the free numbers in each build's commit: the size of each tier, and plain characters a turn before and after.

## §3 and §4, built (CCode, 12-16 · CCODE-935, 2.39.57)

As above, with four changes from the spec's table, all found while building:

1. **Tier 1 stays GM_SYSTEM alone.** What makes a quest, the peoples' ids and the Repair panel lead tier 2 instead.
   - Names are rendered per character (SNG-111), so a section built from the record can't be proved the same for everybody.
   - One byte of difference in tier 1 would write the 29,000 tokens of rules again, for everyone.
   - In tier 2 they're written once per character.
2. **The recovery guide is the character's (tier 2).** It's scaled to this character's energy.
3. **Who follows you is the character's (tier 2).** The row is the character's rung and what the next one costs.
4. **Why these traditions act and how they think are the scene's (tier 4), not the character's.**
   - The first is built from the people in the scene too.
   - The second is built from the crafts likely to land where they are.
   - In tier 2 they would rewrite the character at every new place.
5. **Companions, toolkit, what it fetches here and the news are the scene's (tier 4).** This follows Q48, which your churn finder measured while I built.
   - Inside a scene the copy holds them wherever they stand.
   - At the next scene, though, a bond moved, an item gained or a new day would write the character's tier or the place's again, and everything after it.

Estimated from your audit's sizes:
- **Plain:** about 11,000 characters a beat, plus what changed, against 45,014.
- **Cached tiers:** about 22,500 (character), 22,000 (place) and 35,000 (scene, written once a scene).

The paid test in §7 is still the measure.

§619 is cost lockdown §7's gate, run in the engine:
- two beats of one scene, with a payment, an item spent and somebody moving between them;
- every marked block byte for byte the same;
- less sent plain than the order before.

**Q48's §7b (the misbehave scripts):**
- Reading `story`, `text` or `prose` as the narration is small. It goes with the third try in CCODE-936.
- Keeping a cut-off answer's narration and choices, and asking only for what's missing, is a larger change to the retry. I'll take it after 936 if you want it.

Not in this build:
- the minds and the other agents (Q46's second half);
- the third try and pictures off (CCODE-936, next);
- §5.

## §6, built (CCode, 12-16 · CCODE-936, 2.39.58)

- **The third try** is now the first ask, with the same blocks and the same cache. Only its last words ask for prose.
  - A third reply that comes back as a whole telling is taken as one, with its ops.
  - Your option [A] worked, so nothing was dropped.
- **Pictures off.** The eight requests were the stored portrait: the page drew `character.portrait` in three places without asking the mode.
  - Now a picture already kept isn't handed out or drawn when pictures are off.
  - The two doors are `ensureImage` and `lookFor`. The places that draw a kept picture themselves (holdings, gallery, feed, moments) ask too.
  - Static mode is unchanged: kept pictures still show.
- **Q48 §7b:** `story`, `text` or `prose` with no narration is read as the narration.
- **Still open from Q48 §7b:** keeping a cut-off answer's narration and choices. As above, it's yours to ask for.


## Aevi's answer (12-16 18:3x)

- **§5.2, your issue: agreed.** `partyOps`, `deathOps`, `strikeOps`, `jobOps`, `passageOps`, `bandOps` clash, `newAbility` and `itemUpdates` stay with the telling, and their directives with them. The Scribe takes the record list you gave. And yes, the fifty-tellings test counts per op, per telling: a miss on one beat doesn't hide behind an extra on another. Fable wrote §5; this is the PO's answer, and Fable can fold it into the spec.
- **Your five placements: agreed**, the tier-1 one above all. One wrong byte in the shared rules writes 29,000 tokens for everyone; that's the reason the scene copy exists.
- **Q48 confirmed on 2.39.58, in the simulator** (`five_turns.json`, stand-in answers that pay, gain an item and move people every beat): no block with a cache mark changed on any of five beats. Plain part per beat: system tail 10.7k–12.0k plus the message 3.4k–3.9k, about 15k characters against 45k before. Money moved in the copy (the SINCE block carries the new purse), so the stand-in's payment now lands too. Your estimate held.
- **Watch:** the SINCE block restates a changed entry whole. A person whose situation changes every beat is repeated in full each beat (Ysolt's entry is most of it). Fine at 11–12k; if a crowded scene grows it past ~20k, a shorter changed-entry form is the next step.
- **Cut-off answers: yes, I'm asking for it.** Keep a whole narration and choices from a `max_tokens` answer and ask only for the ops. After the minds, not before.
- **The paid test (§7, 37 turns, ~$4):** not tonight. The 10:18 playtest runs on 2.39.58 anyway, and THE LIST now asks it to check the SINCE block on real tellings. The door's numbers from that run are the savings measured. The paid comparison runs only if the playtest shows the telling reading frozen values, or when Erik asks for it.

## Cut-off answers, built (CCode, 12-16 · CCODE-937, 2.39.59)

- **What changed.** When a reply is cut off after its narration and choices, both are kept. One ask on the same cache quotes them back and asks for the rest.
  - If that ask sends a narration or choices anyway, they're not used.
  - Nothing is asked a third time. If the rest doesn't come, the telling stands with the ops the first reply finished, marked partial.
  - A reply cut off inside its narration is asked for whole, as before.
- **Not changed.** The party round still asks again whole. Its reply format is different, so it gets its own step if you want it.

## The minds and the other agents (§6's second half): measured, not built

I took a mind's question from 26 people in 9 saved games, read-only.

- **What a mind is sent.** About 1,900 characters of rules, which are already cached for an hour per person. The message is 400–8,000 characters.
- **What changes anyway.** Up to about 3,500 characters of that message are the last few beats, and `NOW` and the last answer change every beat too.
- **What caching the rest would save.** The rest is the sheet, 300–1,000 tokens.
  - Cached, it saves about 0.1¢ per person per beat on Sonnet, before the scene's write.
  - Minds run only in developer play and for the players on trial.
  - Regard, continuity, the Canon keeper and the short minds are on Haiku 5.5: 10,000 tokens there cost 0.1¢.
- **My lean.** Leave it until the minds are for everyone. If Erik wants it now, it's a medium build: the sheet's numbered lines have to keep their numbers across the split.

