# SPEC · Power minds: what the powers are working on, and the player seeing it

**Aevi (PO) · 2026-12-17 · Erik's ask, 08:11.**

> Erik: *"I want to make sure the local and regional powers have a mind equivalent. What are they working on, allies and enemies,
> missions and motivations. I want to see them in action in the story. You're on the road and you witness the blue knights charging by
> after a needling. You are invited to a banquet where the unsavory local lord hosts monsters and villains at the feast. Etc."*

## 0 · What this does, in plain words

The world's powers (crowns, orders, lordships, guilds, outlaw bands) stop being a daily dice wheel and start *wanting* things. Each
one has an aim it's working toward, a plan in a few steps, friends and enemies that move with what happens, and people out on the
roads doing its work. When that work crosses the player's path, the player sees it: knights at the gallop, a tax party at the ford, an
envoy with a sealed box, a feast where the lord's guests are worse than he is. The player can join in, get in the way, lie to them,
or let them pass, and whatever they do changes the power's mind and travels as news.

## 1 · What already exists (so this is a layer, not a rebuild)

- **58 powers** in `content/packs/valley/powers.json` (29 sovereignties, 16 orders, 7 lordships, 3 guilds, 3 outlaw). Each has a
  seat, reach, leader, `answersTo`, `rivals`, `opposedBy`, `courtedBy`, `clientOf`, `verbs`, `wantsFromYou`, `offersYou`, `secretsGM`,
  `noticesYouWhen`, `holds` and strength, and four of them `feedsGM` a sovereign (Lucifer, the Ninefold Ascendant, the Hollow King).
- **The power pass** (`powers.js` `powerPass`): every world tick, each power takes **one verb, rotated by the day**, with
  effects on a growth ledger (`VERB_EFFECT`: expand, recruit, feud, protect, quest, crusade, tribute, raid…). The news it makes is
  capped at two a pass.
- **Noticing** (`noticePass`): a power notices the player once, by its `noticesYouWhen`, and standing moves (`movePowerStanding`).
- **News** reaches the telling with nearness (`newsForGM`), latent arcs ferment in regions, and established figures and legends move
  offscreen (`world-tick`).

**The gap:** powers *act* but don't *intend*. The verb is a rotation, not a choice; nothing a power does is a party of people on a
road at a time and place; and the player hears of powers only as news, never meets their business in passing.

## 2 · A power's mind

Shared world state, one per power, GM-only:

| field | holds | example (an order that hunts Needlings: Erik's blue knights) |
|---|---|---|
| `aim` | the one thing it's working toward now, following from its static wants, temper and `feedsGM` | clear the Needling that has been taking memories along the river road |
| `why` | the motive in a line, honest even when the power isn't | a brother of the order came home not knowing his own sister |
| `plan` | 3–5 steps, which one it's on | find its trail → find who sheltered it → run it down → burn the shelter |
| `stances` | power → ally / enemy / courting / owing / wary, seeded from `rivals`, `opposedBy`, `courtedBy`, `clientOf`, `answersTo`, then moved by events | wary of the local lord, who is rumoured to have fed it |
| `missions` | parties in motion: who, how many, from, to, by which road, leaving and arriving on which world-days, after what or whom | twelve riders, from the chapter house to the river ford, days 41–42, after the scinn seen at the mill |
| `hosting` | gatherings at its seat: a feast, a court day, a tourney, an auction, and the guest list | none (an order doesn't feast) |
| `wantsFromYouNow` | the current form of `wantsFromYou`, given the aim | anyone who has seen a lovely stranger who won't eat |

The aim is **GM-only**, like a CLM claim's truth: the telling shows it through what the power's people do and say, and never states it.

## 3 · When the mind thinks (cost stays small)

- **Not every day.** A mind thinks at a **season turn**, and on a **jolt**: a hold lost or taken, a leader dead, a feud turned, a
  mission's end, a player's act for or against it, a Needling exposed in its reach.
- **Only for powers that reach a played region.** Everyone else keeps today's rotation.
- **Haiku 5.5**, about 3,000 characters in and a few hundred tokens out: a cent or so a think, and a few thinks a day across the
  family.
- **The daily verb follows the aim.** On non-thinking days the pass still picks one verb, but weighted toward the current plan step,
  seeded by the day so a world tick stays reproducible (SNG-634's reason for rotating stays true).
- Whoever's game notices a jolt first runs the think and writes it with the shared world's compare-and-swap, as the teller does now.

## 4 · Missions: their business on your road

A plan step that needs people produces a **mission**: a concrete party with a route over `road_lengths`, leaving and arriving on
world-days. The world tick moves missions and resolves the unseen ones (they succeed, fail or come back short, by their strength
against their target's, and the news reports it with nearness).

**When a mission's route passes the player's place on the day they're there**, the telling gets it in a short block:

```
## PASSING THROUGH (seen, not told: what a person here would see or hear of it)
- Twelve riders of the Order of the Bluefield, at the gallop on the river road toward the ford, armed for a hunt. [mission m-041]
```

The player can **join** (and ride with them), **help** (a direction, a name, a lie), **hinder**, **trade**, or **let them pass**.
Whatever they do goes back to the mind as a jolt: stance moves, the mission's outcome shifts, and news of it travels. "The Bluefield
riders were sent the wrong way at the ford" is a rumour two towns over by evening.

## 5 · Hosting: the feast

A lordship or sovereignty can host. The guest list is drawn from its `clientOf`, `courtedBy`, allies by stance, and legends and
Needlings that it shelters. **That's how the unsavory lord's table fills with monsters and villains: the guests are the alliances
made visible.** An invitation reaches the player when the host has noticed them and standing allows (or when a guest brings them).
At the feast:

- **Seating shows stance.** Who sits by whom, who's left off, who leaves early.
- **`secretsGM` leak as overheard**, a line at a time, never as narration that says "this is a secret".
- **A Needling at the table** follows `SPEC_fair_hungers.md`, and the folk tests are on the table too (the bread is the first course).
- **A feast is a place to change stances**: a toast, an insult, a bargain struck under the table.
- **Crashing it is the game (Erik, 08:29).** An invitation is one way in, and only one. The others are whatever a bold player tries:
  a servant's door, a borrowed livery, a guest's arm, a forged seal, the wall, the entertainment. Each is an ordinary roll against
  the hold's guard and the host's temper. Being found out is a **scale, not a wall**: a laugh and a seat at the low end of the table,
  a quiet word and an escort out, guards, or a host who decides an uninvited guest makes better entertainment than a guest. Whatever
  happens is a jolt for the host's mind, and the story of the night travels as news. Done-when (added as check 9): a player who
  tries a way in gets a roll and a consequence sized to the host's temper, never a flat "you can't".

## 5b · Service: the player in a power's work (Erik, 08:25: yes)

A power can take the player into its work three ways, each grown from its existing `offersYou` and `wantsFromYou`:

- **Paid:** a job for a fee, one mission long. Done is done; the coin moves through the purse like any payment.
- **Sworn:** an oath. The player's stance with the power becomes `sworn`; the power's mind now **plans with them in it**, offering
  missions from its plan step ("ride with the Bluefield to the ford") and privileges from `offersYou` (a bed at its holds, its name
  on the road, its enemies as yours). Refusing an order costs standing. Breaking the oath is a jolt the power answers, and its
  enemies may come courting.
- **Pressed:** a hard-tempered power (a levy, a press gang, an outlaw crown) can take service by force. The player can serve it out,
  buy their way out, or run, and each is a story with costs.

The offer arrives as a choice in the telling, never automatically, and the player's own sheet records the bond (who, what kind, since
when, what was promised either way). A sworn player in a party brings the mission to the table; the others choose whether to ride
too. **Done-when (added as check 8):** a sworn player gets mission offers that follow the power's plan step; refusing moves standing;
an oath broken is answered by the power within its next think.

## 6 · In the telling

A short **THE POWERS AROUND YOU** block in the cached scene tier (it changes only on a think or a mission, not beat to beat): for
each power that reaches here, its *visible* posture in a line (what its people are seen doing), its stance to the player, missions
near, and open invitations. `PASSING THROUGH` goes in the turn's changes, since it's this beat's. Both are told as seen, heard or
rumoured.

## 7 · Shared world

Minds, missions and hosting are world state, shared like `syncSharedWorld`: two players in one region see the same riders. A party
witnessing a mission is one event, not one per player.

## 8 · Done when (each a check)

1. **Aims:** every power reaching a played region has an aim, a plan and stances, and each traces to its static fields (no aim from
   nowhere).
2. **Intent shows in the verbs:** over 30 simulated world-days, a crusading order's verbs mostly serve its plan step, where
   today's rotation spreads them evenly.
3. **Missions cross the road:** a mission whose route passes the player's place that day appears in that telling's PASSING THROUGH,
   and not on days it doesn't.
4. **The player matters:** joining, misdirecting or hindering a mission changes its outcome and the power's stance, and the news
   carries it with nearness.
5. **The feast:** a lordship with monster or villain clients hosts; its guest list comes from `clientOf`, `courtedBy` and stance; an
   invitation comes only when noticed and standing allows.
6. **Cost:** minds stay within a few cents a day across the family (the door's usage line for `power-mind`).
7. **Shared:** two players in one region (the simulator's party scenario) see the same mission.

## 9 · Erik's calls

- How often a mind thinks: season plus jolts (my lean; it stands unless Erik says otherwise).
- ~~Can a player be **recruited**?~~ **Ruled 2026-12-17 08:25: *"YES please!"*** (see §5b).
- ~~Feasts by invitation only?~~ **Ruled 2026-12-17 08:29: *"of course a bold player can crash a feast! that's the game!"*** (see §5, crashing).

## 10 · Who does what

- **CCode:** review first; issues to `po/REPLY_ccode_power_minds.md`; if clean, build in three sessions: (a) minds and thinks, and the
  verb weighting; (b) missions on roads and PASSING THROUGH; (c) hosting and invitations.
- **Aevi:** the simulator checks (a 30-day verb run, a party at a crossing); the first playtest (a ride with the riders, and a feast).
- New task id `power-mind` on the door's models page (Haiku 5.5).

## Rollback

Additive: a mind block in world state, a mission list, two prompt blocks. With them off, today's rotation runs as before.

**Ruled (Erik 12-17 14:58):** shared minds, one valley. Aim, why, plan, stances, missions and feasts are shared across the family. Growth, holds and standing are per player (CCode's split in `REPLY_ccode_power_minds.md` §1).
