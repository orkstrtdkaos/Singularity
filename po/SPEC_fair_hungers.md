# SPEC · Needlings (the Fair Hungers): monsters who lie, and the towns that know them

**Aevi (PO) · 2026-12-17 · Erik's idea, 07:45–08:05.** Erik's name: **Needlings**, with other names by place and by hunger (§5b).

> Erik: *"a monster and maybe a villain that is incredibly attractive but lies to the player to get them to a place where they can
> be attacked, taken advantage of in other game ways, robbed, extorted, etc... they would try lots of different things so they aren't
> single dimensional, but they are monsters, not just criminals. the most notorious ones are just like the npcs but out for their own
> hungers... you'd have to beat their deception to get clues."*
>
> *"maybe it could become a running joke where attractive people are always kind of questioned on whether they are that kind of
> monster in the areas those are known."*
>
> *"OF course you could bargain, feed, make it an ally... that's what i did with the Revel and it was AMAZING. But players have to
> figure that out and the game has to be able to adapt to it."*

## 0 · What this does, in plain words

Some people in the world are not people. They look like the loveliest person in the room. They are kind and useful, and they lie,
to walk you somewhere you can be robbed, owed, cut off or hurt, because they are hungry for something and can't stop. A careful
player catches them by noticing what doesn't fit. A careless one pays, and survives. A clever one finds out what they hunger for and
feeds it some other way, and gets a bargain or an ally out of it, the way Loki got Halvex Coil. In the places where they are known,
everyone suspects anyone too pretty. Sometimes they're right, mostly they're not, and the real one laughs along.

Little of this is new machinery. The rule for lies (CLM: claim with `truth` and `speakerBelieves`, decided once; confirm, refute,
expose), NPC minds, regard, the rating register, legends and the record that follows play (Halvex's Reconcile 67) already do most of
it. What's new is **a hidden sheet for the hunger**, **the lure plan**, **tells decided up front**, **the ladder of tactics**,
**turning**, and **regional folk culture**.

## 1 · A Fair Hunger is a person with four hidden things

An NPC like any other (same record, mind, regard, sheet), plus a GM-only block, `hunger`:

| field | what it holds | example (the archivist at the council stacks) |
|---|---|---|
| `mask` | who they say they are: the lie the whole relationship rests on | "Oren, under-archivist, night shift" |
| `nature` | what they are, in a line | a thing that wears the lovely and eats the remembered |
| `feeds` | the hunger, specific: coin, trust, a name, years, a memory, fear, warmth. It's a need, not a goal. They can't stop. | the player's memory of one person they love, taken whole |
| `lure` | the place they're walking the player toward, and what waits there | the sealed stacks after the bell, where the door only opens from outside |
| `tells` | 3–5 seams, **decided when the hunger is made**, never changed: what a careful eye could catch | his ink never dries; he quotes a letter he never saw; he never eats at the table; the lamp-cat won't come near him |
| `satisfied_by` | what else would feed it, if anyone found out: the door to turning (§4) | a memory freely *told* to him, not taken; the archive's own lost letters |
| `ladder` | the tactics, in order (§2); where they are on it | help → owe → rescue (staged) → isolate → lure |

The tells are the fair part. They are fixed at creation like a CLM claim's truth, so no telling can invent a convenient seam or hide
one that should show. They show **as what a careful eye could catch, and not every time** (CLM's own words), never as narration
that says "he is lying".

Every important thing the mask says goes in as a **claim** with `truth: false, speakerBelieves: false`. So their lies sit in
WHAT PEOPLE CLAIM like anyone's, and a beat can refute them.

## 2 · Not one-note: the ladder

1. **Help.** Useful and charming, a step ahead of what the player needs.
2. **Owe.** The help piles into a debt: money, a favour, a secret kept.
3. **Rescue.** A danger they arranged, from which they save the player. Regard climbs.
4. **Isolate.** They work on the player's companions and party: a rumour, a quarrel, an errand that splits the group.
5. **Lure.** The place, the time, the trap.

When the player sees through a rung (a refuted claim, a tell named out loud, a refusal), the hunger **drops back a rung and tries
another way**, the way a hungry thing would. It doesn't give up and it doesn't switch to villain-monologue. Each Fair Hunger has its
own order and favourite rungs, so two of them don't play alike.

**Trust is the food.** The regard system already tracks how much the player trusts them. Their pull, and what they get away with,
rises with the player's trust in them. Believing them is the danger, and doubt is the defence.

## 3 · Losing costs, and doesn't end

Reaching the lure unprepared costs something real and recoverable: the purse, a debt with teeth, a companion's trust, a memory
(written into the character's record as gone, with a way back to find), a wound. Never a dead end. The player knows what happened
afterwards, and the monster is still out there, fed and stronger.

## 4 · Turning: bargain, feed, ally

This is the part Erik found with the Revel, and it has to stay something players **discover**, never a menu option.

- `satisfied_by` is the hidden door. A player who learns what it hungers for (through tells, refutes, other people's stories, the
  folk lore) can offer something else: a bargain.
- A **fed** Fair Hunger stops luring *this* player. Regard can climb honestly, and its mind can start doubting what it is, the way
  Halvex began to doubt his proof.
- An **ally** keeps its nature. It is still hungry, and the hunger is still a story: it may slip, it may ask for more, others may
  hunt it, and the town may not forgive the player for walking with it.
- **The game adapts the way it did for Halvex: the player's play is canon.** The hidden sheet updates with CLM-style `change` ops
  ("how"), never silently rewritten. An authored legend that turns gets its record reconciled around the play (Reconcile 67's
  rule), not the other way round.

## 5 · The towns that know them (Erik's running joke)

A region where Fair Hungers are known carries a `folk` block, made by the generator like any regional content:

- **Folk tests:** offering bread and watching them eat it; asking a stranger's name three times; a mirror by the door; the lamp-cat.
  Some work against some hungers, and none work against all.
- **Sayings and signs:** "too lovely to be honest"; a tavern sign, *No one prettier than the barmaid after dark*.
- **False alarms are most of it.** Lovely, honest NPCs get side-eyed. They carry a little bitterness about it, and a player who
  believes them earns something for it. Accusations without proof are **rumour** (`open`) under CLM: nobody there can know.
- **The real one plays along.** It jokes about the town's paranoia, or points at someone else first.
- **The most notorious one is plain.** Everyone was watching the pretty ones.

~~Regions without them have none of this; the joke belongs to where the danger is.~~ **Superseded (Erik 13:50: "you'll find these
things all over the world and they are generally very attractive").** They are everywhere. What a region carries is what it *knows*:
**known** (a `folk` block like this), **half-known** (a word and a cousin's story, no working tests), or **unknown** (no word, no
defence, no joke; the most dangerous places to meet one). And lovely is the default, by the local idea of lovely
(`fair_hungers.json` `everywhere` and `lovely`).

## 5b · What they're called (Erik, 08:04: "they can be called different things in different places and by what they're after")

A per-region naming table, so who is talking shows in the word, and two towns can fear one creature without knowing it's the same:

| who says it | the word | where it comes from |
|---|---|---|
| everyone, in a tavern | **Needling** | Old English *nídling*, "one who serves of necessity, a slave, bondman" (Bosworth-Toller): bound to its hunger. Need, with a needle in it. |
| old charms, grandmothers | **a scinn** | Old English *scín*, "a deceptive appearance, a spectre, phantom"; *scínhiw*, "a form produced by magic". It sounds like *skin*, and the mask is one. |
| the codex, archivists | **the Pellaces** (one *pellax*) | Latin *pellax*, seductive and deceitful at once (Virgil's word for Ulysses). Softer: *illecebra*, an allurement, the bait. |
| the frightened, where they're worst | never the name: **the Lovely**, **the Kind Ones** | folk avoidance (the Greeks' "Kindly Ones" for the Furies; "the Good Neighbours" for the fae). Saying "Needling" aloud is bad luck there. |
| a town that's lost people to one | by its hunger: **name-reaver, mind-thief** (OE *gemynd*, memory), **trust-leech, coin-wight, warmth-eater** | what it took from them |

## 5c · The larger hunger (Erik, 08:05: "they will definitely play into the larger unsatiated arcs somehow")

The world is already about hunger. `valley/lore/world_framing.json`: a third of the world is gone because "the craving for power to
drive the old nanotechnology was insatiable"; nothing external ate it, its people spent it, "small and everywhere", which is why its
name is a word for gnawing hollow from within. Needlings are that craving still walking: hollowing people from within (a memory, a
trust, a name), one at a time, small and everywhere. Ties to make, each Erik's to rule:

- **The Abyssal Choir is their honest mirror.** At the Appetite Halls the Choir names, out loud, what you are hungry for; at the
  Bargain Gate it sells you exactly that, perfectly fair. A Needling is the opposite: it hides its hunger and cheats. So **the Choir
  can name a Needling's hunger**, and that is one of the ways a player finds `satisfied_by` (§4). Bring a suspect to the Halls, and
  learn what it wants. Lean: some Needlings are people the Choir named who couldn't bear the naming, and the hunger became the whole of
  them. The Choir knows, and considers it their fault or their failure; an arc either way.
- **They feed the world clocks.** A Needling that eats unchecked is the old craving coming back, a small push on whichever world
  clock or ending runs on hunger and consumption. One that a player feeds another way, or turns, pushes it back a little.
- **Ruled yes (Erik 13:50), with "it should make sense what the needling is pushing on in terms of the arcs".** Done in
  `fair_hungers.json` `arcs`. Each kind pushes the hunger arc its hunger belongs to:
  - trust and names push the Widening (the Unmet);
  - coin pushes the Long Petition (the Hollow King);
  - warmth pushes the Long Sleep (the Unbodied);
  - memory pushes the Glare (the weakest fit, Erik to rule).

  The push goes through `arcAffinities`: +1 while it feeds unchecked, and −1 if it's turned. A Needling is a mortal partway down a
  Sovereign's road, not an agent: hungry and lying, never correct. The GM never says so.
- **The notorious ones are legends.** The most notorious (the plain one, §5) belongs in the legend roster with `villain_escalation`
  beats, and like Halvex can be turned by a player and reconciled around the play.

## 6 · Rating

"Attractive" comes out at each character's rating through the existing per-rating register (`ratingRegister()`) and romance
guidance. For the family's younger players that's glamour, charm and the uncanny, never more. The hunger's harm is game harm
(coin, debts, memories, wounds), never sexual.

## 7 · Cost

A Fair Hunger is worth its NPC mind (one Haiku call when it acts). Minds stay off elsewhere in playtests (`?mind=0`), but for a
scene with a Fair Hunger in it the mind runs, because a deceiver without an inner life is a puppet. The hidden block lives in the
cached scene tier (it doesn't change beat to beat). The ladder's rung and the regard number go in the changes-since-the-scene-began
block (§6 of the cost lockdown).

## 8 · Done when (each a check, not a feeling)

1. **Fair:** in a scripted session (the simulator, with recorded answers from one real paid run), a player who acts only on the
   shown tells and refuted claims declines the lure before rung 5, with no dice roll deciding it.
2. **Costly, not fatal:** a player who believes everything reaches the lure and loses something listed in §3, and play continues.
3. **Not one-note:** after a refuted claim, the next beat shows the hunger on a different rung or a different approach. No villain
   speech, no retreat.
4. **Fixed tells:** across ten beats, every shown seam is one of the `tells` set at creation; no new seam appears.
5. **Turnable:** a player who finds `satisfied_by` and offers it gets a bargain, and later tellings honour it. The record shows the
   change with its "how".
6. **Folk:** a region marked as knowing them shows a folk test or saying within its first scenes. A lovely honest NPC there is
   suspected at least once. A region without them shows none.
7. **Rated:** the same lure told for a younger character stays at its register.

## 9 · Who does what

- **Erik:** the name; whether the first one is authored (a legend, like Halvex) or generated; which region knows them first.
  **Ruled 12-17 13:41:** "you can probably write a needling legend, epic, or notable, w/e you choose to place in the world. use
  that one's template for when the world meets others, but we'll need to know the variables they can go by too, so you might need
  to make one of each kind". Done by Aevi in `content/packs/valley/lore/fair_hungers.json`:
  - **The first one is authored:** *the Other Half of Lowmarket* (epic, a trust-leech). It is Hobb Tamsett, a plain witness at
    the Table of Kept Terms who holds the other half of more tallies than anyone. Its lure is the Settling.
  - **One of each kind** (trust, names, memory, coin, warmth), each with its slots for the generator: masks, rung order, tell pool,
    `satisfied_by`, loss cost. Four notables are placed: Oren at Archive Hollow (memory), Corisande at the Hall of Mirrors (names),
    Master Quell at the Hundred Markets (coin), and Ilse at the Grief House (warmth).
  - **The variables they go by:** the `naming` block (common, by hunger, local).
  - **The first region to know them is Lowmarket.** Its `folk` block is the template: split-a-tally as a folk test, sayings and
    signs, Merrit as the false alarm, and Hobb playing along.
  - The file isn't in the manifest: session (a) wires it, and moves the legend into `legends.json`.
- **CCode:** review this first. Issues go to `po/REPLY_ccode_fair_hungers.md`; if it's clean, build it in two sessions: (a) the hidden
  block, tells, claims and ladder; (b) turning, folk culture and the checks.
- **Aevi:** the first playtest (Vell meets one), and the done-when runs.

## Rollback

Everything here is additive: a hidden block and a regional block. Removing a Fair Hunger leaves an ordinary NPC with claims on record.
