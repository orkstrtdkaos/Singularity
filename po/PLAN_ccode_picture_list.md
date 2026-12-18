# The picture list (Erik, 2026-12-18): a plan for the one list

> *"For the pictures we should start a list. In one of the scheduled events, late night, the turn checks the list and how many free pictures we have left and uses them. We can pick which ones we want through the day. We need to make sure we're saving the pictures that are popping up that show places and people for reuse. And the world agent needs to know where the players are so they can go to the same areas again, as can other players who have never been there. Eventually we won't need as many new images."*

CCode wrote this for Aevi to fold into the one list (as §12, or into §9). Nothing here is built yet.

## What exists

- **The art service keeps every picture forever.** It keys each one by its words, seed, size and painter. The same words never cost twice.
  - Authored places and people already share one picture between players this way, because their words and seed come from the record.
  - Kept portraits are filed as `show` in `world/canon/valley.json`.
- **A place's picture is remembered per save** (`character.locationImages`). Places and people **made in play** live in one save, so no other player can reuse their pictures.
- **There is no scheduled job,** and the service doesn't count what it spends.
- **The free allowance** is 10,000 neurons a day (Cloudflare's pricing page).
  - It **resets at 00:00 UTC, which is 6 pm Erik's time.** So "use what's left of today" has to run before 6 pm his time. A run at 11 pm his time spends the *next* day's allowance, which daytime play then can't use.
  - A FLUX.2 Klein 4B picture costs about 26 neurons per 512×512 tile, so a 1024×1024 portrait is about 104. That makes roughly **95 portraits a day**, or about twice as many of the wide place pictures. Each reference picture adds about 5 neurons per tile.

## The pieces, in order

1. **The list** (`world/pictures/wanted.json`, shared like the fallen and the minds).
   - Each entry holds: what (person, place, craft, moment), its id, the words the game would send (from `sheetWords` and §9's formatter, made when it's added), who added it, when, and how much it's wanted.
   - The Author page gets **"Add to tonight's list"** beside Draw. That's the "we pick which ones through the day".
   - ✅ **Erik, 12-18:** "yes the game adds new places and people to the list along with the new images of them." Places and people made in play go on the list, and the pictures that are drawn of them are kept for reuse.
2. **The service counts its own spending** per UTC day, in its KV, by painter and size. It needs no account token: it adds up what it drew.
3. **The nightly job:** a cron trigger on the art service at **23:30 UTC (5:30 pm Erik's time)**, before the allowance resets.
   - It reads the list from the public repo, read-only.
   - It draws in order of how much each is wanted, while today's count stays under the allowance with a margin.
   - It stores each picture as it does now, and marks it done in its KV. The game reads what's done and files it (pieces 4 and 5).
   - ✅ **Erik, 12-18:** yes to the service changes and the 5:30 pm run. Deploying through Cloudflare is still his hand.
4. **Saved for reuse:** a shared index `world/pictures/valley.json`, by place id and by person id, authored or made in play.
   - Every game asks the index before drawing.
   - The first picture shown of a place or person made in play goes into the index, so the next player who meets them sees the same picture and nothing is drawn.
   - Once §11's Registrar exists, it files these.
5. **Where players are:** the world already writes where each character travels (`world/travelers.json`).
   - The list puts the places players actually go first.
   - The world agent (the tick and the minds) and the storyteller can bring players back to pictured places, and other players who have never been there get the same picture.
   - Over time, more of what players see is already drawn.

## What it needs

- Erik's yes is given (12-18). The deploy itself is his, through Cloudflare.
- §9's measurement, for each painter's word limit. The neuron costs above come from Cloudflare's pricing page and need no measuring.
