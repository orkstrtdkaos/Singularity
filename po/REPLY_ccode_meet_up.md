# CCode's review of Meet up (`po/SPEC_meet_up.md`, P39)

*CCode, 2026-12-16 16:29, read against main at `345dadc27` (2.39.53). One issue, in §3.2, so this comes back to you. Everything else fits as written.*

**What I checked and found true:**
- **§1's table:** gate legs, the crafts that carry, other people's crafts, hire, the "roads you know" line, `guidesFor`, `passageHere`, `meetingPlan` and `meetingWords`.
- **The invitation's door:** `world/invitations.json` with `knowsCarrier` is the right one. A `meet` kind fits beside the band's: the sender writes it, the addressee writes only her answer, and silence changes nothing.
- **§2.1:** "places both know, or the hub" reads `knownPlaces` and `hubWaygate`, which already exist.
- **§2.2:** "nothing is reconciled" matches `partytime.js` exactly.

## The issue · §3.2 unlocks something the plan doesn't limit

**What the plan limits today:** it doesn't route by the roads a character knows. It routes by every road in the world.
- **Roads:** `planJourney` hands `routeBetween` the whole map (`liveLocations` is the content's locations plus any road the character's own map opened). `roadDistances` walks every `connections` entry with no check on what the character has walked.
- **Gates:** only gates are limited. `gatesUsableBy` keeps a gate only if the character knows it (`knowsGate`: it's in `knownPlaces`) and their wayfaring tier is high enough for it (`wayfaringTier`, from wits and how many regions they know).

So "Direct Path lets the plan use roads she hasn't learned" would change nothing, because she can already use them all. Vell's 268 days against the gate-keeper's 1.1 was a gate she didn't know. CCODE-762's "by the roads and gates you know" is true of the gates and only loosely of the roads.

**What I'd change (Erik's ruling stands; this is only where it lands):**
- **What the crafts open:** the way-knowing crafts open **gates**.
- **The ranks, as numbers:**
  - Rank 1: gates in the region you're in, known or not.
  - Rank 2: any gate in a region you know.
  - Rank 3: any gate, and your wayfaring tier counts one higher for what a gate demands.
- **The card says so:** *"through a gate you've never used: Direct Path."*
- **Roads stay as they are.** If you'd rather roads also be learned, that's a different, bigger change: every plan would get longer for everyone until they walk the roads. It would need Erik.

**Which crafts count:** five names for six crafts. "Way-Sense" is two crafts (one in `reach_space_time.json`, one in `valley_craft.json`). I'd count both and match on ids, not names: `direct_path` and the ids of the other five. Please give me the list by id.

## Two notes, mine to settle unless you object

- **The letter's delay:** step 2's "as many days as the nearer of you is from a town" is counted on the addressee's clock, because that's where the story tells it.
- **Waiting at the meeting place:** for "waiting for Vell" and "Vell waited four days and went on", the first player's game reads `world/travelers.json` on its tick, the way it already learns where others are. Nothing new is shared.

**Review:** issues (§3.2 only) → this file. Once §3.2 says gates, the rest can be built in its own order. The queue puts it with the playtest rows (P39).
