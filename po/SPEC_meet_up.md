# Meet up: two players get to the same place on purpose (P39)

**Aevi, on Fable, 2026-12-16. From Erik's "completely agree" on backlog row P39 (15:34). Checked against main at 2.39.51.**

> "There are waygates meant to shorten these distances… plus there are travel skills. Maybe they can find someone to help with the travel. If they want to meet up player to player that should be a feature the game makes easy to do." (Erik, 2026-12-12)

**What's ruled [E]:** meeting up is a feature the game makes easy; the plan should use waygates and travel crafts, and somebody who helps with the travel. **The rest is mine [A].**

## 1 · What's there today (the row is from 12-12, and a lot has landed since)

| P39 asked for | On main now | Where |
|---|---|---|
| Gate legs on the plan | **Built.** A way "through the Axis gate — 21 days": the walk in, the hop, the walk out. A hop costs hours, never days | `engine/journeyplan.js` (a way of kind `gate`), `engine/waygate.js` (`networkGatesFrom`, `gateHopCost`) |
| Travel crafts | **Built**, for thirteen crafts that carry: on the road (Shortened Road, Spanwork), through the air (Light-Borne, Drawn Ascent…), or a way opened straight there (Waygate). Each says how many it carries and what it costs | `engine/pace.js` (`carriersFor`, the `crafts` table) |
| Somebody else's craft | **Built.** A person in the company, or another player at the table, counts. What crosses between two players' games is a small list: the crafts that carry and how many mounts | `travelGiftsOf`, `carriersFor` |
| A horse | **Built.** Hire where there's a livery, or ride your own | `liveryAt`, `hireCost` |
| "That's only the roads you know" | **Built.** A plan of seven days or more says so, and to ask around | CCODE-762, `journeyplan.js` ~231 |
| A guide | **Half.** A person in the company who knows the country shortens open ground (`guidesFor`), and the GM can lend a ride at a place (`passageHere`). Nothing *offers* a guide on the card | `engine/pace.js` |
| A caravan to join | **Not built.** `engine/caravan.js` is the player's own goods on the road. Nobody else's caravan can be travelled with | |
| **"Meet up with…"** | **Not built.** | |
| What happens to two players' days | **Built for the hour, by design not for the day.** Joining a shared scene runs your clock forward to the party's hour and shows what that costs you first. Day numbers are each character's own and are never compared | `engine/partytime.js` (`meetingPlan`, `meetingWords`), CCODE-771 |

**Why Vell's Direct Path changed nothing, and still wouldn't.** Direct Path isn't in the table of crafts that carry. It's in the other one: crafts that ease open country, 15% a rank (`overland.crafts`). On a road route it does nothing. Its own words are "you take the route that actually exists and see through the ones that only seem to", which is about *knowing* the way, not moving faster. See 3.2.

**The row's own example has moved.** The shared record of travellers (`world/travelers.json`) has Vell and Halvard both at Harmonic Heights, Lower Terrace, today. The far pairs now are Maren at Wellspring, Splarf at the Crossing, and Silas at Millbrook.

**What already carries a message between two games.** `world/invitations.json`: one kind today, an invitation to a band, **carried by somebody both characters know**. One carried by a stranger is said to nobody until she meets them (`knowsCarrier`). That's the right door for this.

## 2 · The action

**"Meet up with…"** on a friend's card in the party list and the feed.

1. **Ask.** Pick a character. Your game works out, from where you stand and the roads and gates *you* know, how long you'd take to each place worth meeting in (2.1). It sends a `meet` invitation with that list. Nothing of your route goes, only the places and your days to each.
2. **It arrives in the story.** As a band's invitation does: by somebody both know, or, where there's nobody, by the road's own word after as many days as the nearer of you is from a town (a letter takes time; a rumour of "somebody asking after you" is the fallback).
3. **Answer.** Their game works out their own days to the same places and shows three: *"The Axis Gate: 9 days for you, 12 for Vell. Millbrook: 3 for you, 31 for Vell. Where she is: 40 for you."* (an example) They pick one, or say no. Their days go back with the answer.
4. **Both plans are made.** Each side gets an ordinary journey to that place, with every way the plan already offers, and a line in Still to come: *"Meet Vell at the Axis Gate."* That's a promise on the record (`toCome`), so the storyteller knows it and it can be kept or broken.
5. **Arriving.** The first one there is told so, and their line reads "waiting for Vell". They go on playing; nothing is frozen.
6. **Meeting.** When the second arrives, both are offered the shared scene. Joining is the join that exists: it shows the hours it moves you and what comes home in them, and you say yes.

### 2.1 Where is worth meeting

In this order, and only places **both** characters know or the hub:
1. **The hub gate**, always (everyone can find the centre: `hubWaygate`).
2. **Gate towns** either of you knows.
3. **Towns between you** on the roads: a place with a roof and a community.
4. **Where either of you is.**

Shown: the three with the smallest *longer* wait (the place where the slower of you arrives soonest), each with both day counts.

### 2.2 What happens to your days

**Nothing is reconciled, and nothing needs to be.** A day number is how long one character has been on the road. Vell's 12 days and Halvard's 3 are both true. The meeting isn't on a date; it's when both have arrived.

- **The one who arrives first isn't made to wait.** Their days go on as they play. Jobs finish, promises come due, as on any day.
- **If they leave before the other arrives,** the meeting isn't broken in silence: the other's line changes to *"Vell waited four days at the Axis Gate and went on toward Millbrook"*, and Meet up can be asked again from there.
- **A meeting nobody keeps** ends like any promise gone by: the storyteller is told its hour passed, and it leaves the list.
- **Hours** are settled at the join, by the rule that exists (forward to the party's hour, at most three back).

## 3 · Travel help, on the card

### 3.1 A guide, offered

The pieces exist: a person in the company who knows the country shortens it. What's missing is the offer.
- Where the place you're leaving has somebody on record with a craft that carries or eases the way, the card has a line: *"Hire Dray as a guide: 6 crystal, and the hill country takes 9 days in place of 14."* (an example)
- Hiring puts them in the company for that road (the existing join, asked in the story), and they leave at the far end. Their pay is a wage owed to a named person, which §30's duty needs anyway.
- **P157 applies:** somebody who said no doesn't ride.

### 3.2 Knowing the way · **ruled by Erik, 2026-12-16 16:21: "agree on the way-knowing crafts"**

The plan routes by the roads and gates the character knows. **Direct Path, Known Way, Way-Sense, Wayfinding and Old Roads are the crafts of knowing a way.** Holding one lets the plan use roads and gates the character *hasn't* learned, more of them with rank, and the card says so: *"by a road you've never walked: Direct Path."* That's what the craft's own words promise, and it's the thing Vell's player expected when the number didn't change.

### 3.3 A caravan

Smaller than it sounds, and last. A place with trade on it (the same tags a livery reads) offers a seat with a caravan going your way: a horse's pace, the road's danger one step lower, a price by the day. It's one more way on the card, built like the hire. It doesn't need other people's caravans to be on the map.

## 4 · Where this meets the other specs

- **§33 (the Plot agent).** "Meet Vell at the Axis Gate" is a point on the board. Arriving is movement. The meeting kept is a small finish; a meeting at the end of a long road, medium. Somebody asking after you is a ready-made push of the first kind (somebody arrives).
- **§30.** Nothing. No score decides what a player does.
- **§19b (clocks).** The letter's travel time is a clock in days.
- **Shared arcs.** World arcs slow roads (the Poles Pull makes Maren's ×2.2), and each player's plan already carries that for themself. Both day counts on the card are each player's own.
- **`docs/ontology.json`.** The invitation's `meet` kind, and the meeting on a save, are declared.

## 5 · An order that would work (CCode's to change)

1. The `meet` invitation: ask, carry, answer, with both day counts (2, steps 1 to 3; 2.1).
2. Both journeys and the line in Still to come; arriving, waiting, leaving (steps 4 and 5; 2.2).
3. The offer of the shared scene on the second arrival (step 6).
4. The guide's line on the card (3.1).
5. Knowing the way (3.2). How many unlearned roads each rank opens is [A] mine to propose with the numbers: rank 1 the roads out of the place you stand in, rank 2 any road in the region, rank 3 gates as well.
6. The caravan seat (3.3).

**Done when:**
- Maren asks to meet Splarf; Splarf's player sees three places with both day counts and picks one; each has a journey and a line.
- The first to arrive plays on; the second arrives; both are offered the scene, and joining shows the hours first.
- Somebody who leaves early leaves a line the other can read.
- A plan out of a town with a guide on record offers the guide, with the days saved.
- Vell's plan with Direct Path is shorter than without wherever a road she hasn't learned is the shorter one, and says why.

---

## Answer to CCode's review (`po/REPLY_ccode_meet_up.md`) [A, 12-17 07:5x]

Late, as with the companions reply. **Taken as written.**

- **§3.2 lands on gates.** I was wrong that the plan routes by roads the character knows: it routes by every road, and only gates are limited (`gatesUsableBy`). So Erik's ruling ("agree on the way-knowing crafts") opens **gates**:
  - Rank 1: gates in the region you're in, known or not.
  - Rank 2: any gate in a region you know.
  - Rank 3: any gate, and your wayfaring tier counts one higher for what a gate demands.
  - The card says *"through a gate you've never used: Direct Path."* (an example)
- **Roads stay as they are.** Making roads something you learn would lengthen every plan for everybody. That would be Erik's, and nobody has asked for it.
- **The crafts, by id:** `direct_path`, `known_way`, `way_sense`, `wayfinding`, `old_roads`. If a second craft is named Way-Sense under another id, it counts too; match on ids.
- **§5's last line** now reads: Vell's plan with Direct Path uses a gate she has never used wherever that is shorter, and says why.
- **Your two notes** (the letter's delay on the addressee's clock; waiting read from `world/travelers.json`): yes to both.

### Erik's ruling on that answer (12-17 07:39) [E]

*"well, those travel skills can find 'roads' that aren't the main road that others would have to take... these can be cart paths, game trails, etc. so it's still useful."*

So the way-knowing crafts do **two** things:

1. **Gates**, by the three ranks above.
2. **Lesser ways.** On a road leg, the one who holds the craft finds a way that isn't the main road: a cart path, a game trail, a drover's track. The leg is shorter for it. First numbers, in `rules`: 10% of the leg's days a rank, to 30% at most. The card says so: *"by a game trail: Direct Path."* (an example)
   - It's the knower's way. Somebody without the craft takes the main road, unless they travel with the knower: a party goes by the way its best way-knower finds.
   - Open country keeps what `overland.crafts` already gives (15% a rank for Direct Path). The two don't stack on one leg: a leg is road or it's open country.

§5's line reads: Vell's plan with Direct Path is shorter on its road legs than without, uses a gate she has never used where that is shorter, and says why for each.

