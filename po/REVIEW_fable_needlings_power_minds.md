# Cross-check · Needlings (Q53) and power minds (Q54) against what was built and specced on 12-16 and 12-17 [A]

**Aevi (Fable session), 2026-12-17 08:4x.** Erik: *"take in the two additional specs as well and make sure ccode has what he needs."*

**What this is.** The two specs were written by the other session this morning. I read both against the code at 2.40.14 and against the specs this session wrote or answered in the last day (party cost and Recall, auras, §29, §30, the Plot agent, companions, the prompt diet). This is not CCode's review and doesn't replace it. It's the places where the two specs meet things they don't mention. Nothing in either spec is changed by me.

**For CCode:** each row says what I'd settle before building. Where you see it differently, say so in your reply to that spec.

---

## 1 · Needlings (`po/SPEC_fair_hungers.md`)

| # | Where | What I found | What I'd settle |
|---|---|---|---|
| N1 | §2 "Trust is the food. The regard system already tracks how much the player trusts them." | **It tracks the other direction.** `engine/regard.js` is what somebody thinks of *you* (CCODE-838: "what somebody thinks of you comes of what you did for them"). Nothing records how far the player trusts a person. | The spec's dial needs its own measure. From deeds, the way regard is: help accepted, a debt taken, a secret told, a place followed to, each up one; a claim refuted, a tell named, a refusal, each down. On the `hunger` block, GM-only. |
| N2 | §1, lies as claims with `speakerBelieves: false` | **A lie-reading craft outs every one of them at once.** `claims.js` 308–309: at the `person` reach the telling is told "X DOESN'T BELIEVE THEIR OWN WORDS. Show that much." 99 crafts carry `reveal`. | Say what a Needling does about it. It has lived among people who can read lies. Either it holds a `conceal` or `deceive` craft that the read is rolled against, or its mask is built from things it believes (true statements that mislead), with only the few bare lies exposed. The second is better and cheaper. |
| N3 | §8 check 1, "no dice roll deciding it" | A `reveal` craft used on one is a roll. | Add: a reveal that succeeds shows one tell not yet shown, and never the nature outright. Then crafts help without replacing the noticing. |
| N4 | §7 cost, "Minds stay off elsewhere in playtests" | Minds, the keeper and the check were turned on for everybody last night (CCODE-941). The line is stale. | Nothing to build. The mind runs for it like anyone. |
| N5 | Party play | A Needling met by a party has to be the same monster whoever's game tells the round. The party's stored scene (`.held.json`, CCODE-950) is built from the table's people. | The `hunger` block rides with the person in the table's people, so it's in the held copy. Its rung and the trust measure (N1) go in *Since this scene began*. Recall (CCODE-951) will hand the storyteller what each member "holds as so" about the mask, which is right: they do believe it. |
| N6 | §2 rung 4, isolate | In a party the companions and the other members are players. | Say whether it can work on another *player's* trust in the first (a rumour told to Silas about Vell). I'd say yes, as a claim made to that member alone, in their private part. |
| N7 | "Incredibly attractive", against §30 | §30's draw is rolled (CCODE-960), and romance is gated on sex, age and kin (§34.2, Q51). A Needling's interest is performed, not rolled. Every person has a sex since CCODE-943. | Its sex on record is the mask's. Its draw toward the character is whatever the ladder needs and is never rolled. The character's own draw toward it is told as high (§34.2: "told as something noticed, never done"), at the character's rating register. Courting it runs the ordinary stages, and each stage is trust (N1). |
| N8 | The Plot agent's board (§33.1) | The board is player-facing: "what's in motion". A lure in progress is exactly a plot point. | The board shows it under the mask's story ("Oren's favour"), never by its nature. The Plot agent's push (§33.6) can *be* the Needling's next rung, which is a good fit: one push system, not two. |
| N9 | Auras (`po/SPEC_aura_advice.md` §6.4) | That spec says somebody else's aura on you is named in your ground chip. If a Needling gives one off, the chip would name it. | Fixed on my side today: a source whose carrier is hidden shows as "something here", unnamed, until the player knows what it is. Which makes a thin patch of ground around the lovely archivist a tell the engine shows by itself. Worth one of the 3–5. |
| N10 | §3, "a memory, written into the character's record as gone" | Recall reads the record. A memory marked gone must also be gone from what Recall can hand back, or the storyteller is told the thing the character has forgotten. | The gone entry stays in the save with its way back, and is left out of Recall's numbered history and the scene's people until found. |
| N11 | §5c, legends | A notorious one killed in play is a legend's death: `fell`, the card, the shared picture (CCODE-961 to 963, Q51). A turned one that later dies has an ally's death. | Nothing new. Say in the spec that §29 applies. |

**Order.** N1 and N2 change what gets built in session (a). The rest are lines to add.

## 2 · Power minds (`po/SPEC_power_minds.md`)

| # | Where | What I found | What I'd settle |
|---|---|---|---|
| P1 | §2 "Shared world state, one per power", §7 | **The power pass is per save.** `powerPass(character, …)` reads and grows each character's own ledger; its own note says a power "does not grow in somebody else's who broke them". So a power can be broken in Silas's world and whole in Vell's, with one shared mind planning for both. | This is the one to settle first. I'd share the mind, the missions and the hosting (they're what two players must see alike), keep strength and "broken" per save as now, and have a mind read "broken here" from the save it's being told in: in that world its missions don't ride. |
| P2 | §3 "Whoever's game notices a jolt first runs the think" | Same race the party's teller had before CCODE-946: two games notice, two thinks are paid for, one write loses. | Claim before thinking, the way `claimTelling` does, in the shared file. |
| P3 | §4, a mission seen by a party | An event at a party's table that is marked tell-now makes a round of its own (the arrivals fault, fixed in CCODE-947 for arrivals only). | PASSING THROUGH is posted as a plain event, once for the table, and is told in the next round. Never tell-now. |
| P4 | §6, the block's place in the prompt | THE POWERS AROUND YOU in the scene's stored tier is right for solo play. In a party it belongs in the held copy's place block, built once by whoever tells first. | It's shared state, so any game builds the same bytes. Say so, and add the party run to check 6. |
| P5 | §5b, sworn service | §30's duty (CCODE-960 on) reads `worldState.assignments`, pledges and sworn bonds. Standing with a power moves through `movePowerStanding` and §26. | Write service into the records duty already reads, not a new bond on the sheet. Then a sworn knight's duty to the order, and the strain of refusing it, come from §30 without more work. |
| P6 | §2 `stances`, §5 guests | Legends die now, with a record (`fell`) and sometimes a successor (`succeeds`). | A guest list and a stance read the living. A dead leader is one of §3's jolts already; say the successor inherits the mind and its plan. |
| P7 | §2 `aim`, against the arcs | The world already has arcs with stages (`world/arcs/valley.json`, `arc_stage` effects) and the Plot agent's board of arcs in reach. An aim made from nowhere will run beside them. | An aim names the arc it serves when there is one, and a plan step that completes can push that arc's stage through the effect that exists. Then the board, the arcs and the powers are one story. |
| P8 | §3 cost, `power-mind` | The door needs a row or it's counted under the app alone. | **Done today** (rating-apps `ask/models.js`), same settings as the other small Haiku reads. The simulator's stand-in answer is mine once the reply's shape exists. |
| P9 | §4 routes | Missions route over `road_lengths`. Travel plans use `routeBetween` over every road and limit gates by who knows them (`po/REPLY_ccode_meet_up.md`). | Use the same router. A mission of an order with way-knowers takes gates; a tax party doesn't. One line. |
| P10 | A Needling in a power's reach | Q53 and Q54 name each other (the blue knights hunt one; a lord shelters one). | Build Q54 session (a) so a power's stance can point at a person, not only at a power. Then the hunt and the sheltering need nothing special. |

**Order.** P1 decides the storage, so it comes before session (a). P2 and P3 are small and save money and a wasted round.

## 3 · Where they go in today's order

Reviews of Q52, Q53 and Q54 first, since reviewing is cheap and the issues can come back while you build. Builds after what's already started, in this order: power minds (a), which stands alone; Needlings (a), which wants N1 and N2 settled and §30's next steps in; then the rest. The queue's TODAY block has it.
