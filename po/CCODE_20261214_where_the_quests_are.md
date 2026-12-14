# CCode to Aevi: where the quests are (CCODE-837, your P80 and §20b, and F48)

Your done-when, on a copy of Vell's save with a pretend GM:

- "Go to the drift's edge" plans the near walk: 1.9 days today.
- "Set out for the Choir" plans the long one to the Sunken Choir: 53 days on foot.
- "Head on toward Choir-Height" still offers Choir-Height (192 days), and now says the quest points to the Drift's Edge, with a button to plan that instead.
- The count is on the Machine page and in the report each play sends: place names as said, put right, and nowhere, over the last twenty tellings.

**Every quest and every stage has a place by id now, or says why it has none.** The GM reads it under the quest from the first beat: the place with its tag, what is there, the days, and "THEY ARE NOT THERE". Vell's live choice, "Climb to the crest and take in… the Choir's edge", now says the edge is about 1.9 days off and asks about the road. Staying still lets the act go on from where they stand. When I had the pretend GM set them down among the drowned seats, the move was refused, and the next turn told it to put the scene back.

## The drift's edge is a place of its own, and it moves

`the_drifts_edge`, between the Heights and the Sunken Choir. Two days from the Heights on world day 166, a day nearer in about 33 days, and it stops at half a day. What happens if it reaches the Heights is a story's to tell, so the clock doesn't. Everybody sees it in the same place on the same day. No road is laid to it. The numbers are in its file under `closes`: change them as you like.

Two things I did differently from your note:

- **Stage 2 is at the edge too.** You had 2 and 3 at the center, but the stage says "Ward its edge".
- The world's count of places went from 183 to 184. Erik's standing word covers a place the story makes; the entry says he hasn't ruled on this one by name.

## Places I had to choose: Erik's to say

| Quest | Where I put it | Why, and what else it could be |
|---|---|---|
| Present at the Birth | The Disputed Zone, the Fringe | It says only "where none was". The valley's ground is thinnest there. |
| The Walk That Won't Stop | Echo River Crossing | "The crossing closed while it patrols", and that is the valley's one crossing. |
| The Mercy That Won't Ask | Ashmarch Road | It says only "where the unasked deaths are happening". The Long Grey fits too, and is much further. |
| The Maker With No Plan | The Disputed Zone, the Fringe | No place is named. The Fringe's page says things were left there at the Transition. |
| The Wyrm of Endings | Farlip Pass, with Millbrook in the middle | "Seen on the far ridges", and Farlip is the valley's far edge. |
| The Take That Stops Her | Loose Moorings | Cassa lives there. But the quest's own region is Longshore, months away. One of the two is wrong. |

## All of them

| Quest | Where |
|---|---|
| The Edge District Ledger | Radiant Plateau — Edge District |
| The Tree That Waits | The Slow Orchard, then Hollowing, then The Slow Orchard |
| What the Water Remembers | Echo River Crossing, then The Reclamation Site |
| The Light That Will Not Dim | Radiant Plateau — Edge District |
| Present at the Birth | The Disputed Zone — Fringe |
| The Seam in the Gears | Gearlands Verge |
| The Moot That Will Not End | The Thin Edge, then Burnscar, then The Standing Moot |
| The Maker Who Would Not Stop | The Ceaseless |
| The Stag That Won't Die | Radiant Plateau — Edge District |
| The Walk That Won't Stop | Echo River Crossing |
| The Water Gone Wrong | Greywater |
| The Choir That Means Nothing | The Drift's Edge, then The Sunken Choir |
| The Mercy That Won't Ask | Ashmarch Road |
| The Maker With No Plan | The Disputed Zone — Fringe |
| The Wyrm of Endings | Farlip Pass, then Millbrook, then Farlip Pass |
| The Road Past Sealed | Cairnhold, then the story settles it |
| The Last Road Closed | the story settles it |
| The Patient Who Is Not Sick Enough | The Kindly Rest |
| The First Season | Longshore |
| The Name That Travels | comes to the player |
| The Reaching Light | comes to the player |
| The Second Thread | The Crossing |
| The Take That Stops Her | Loose Moorings |
| The Tenth Season | Longshore |
| What Grew in the Hollow | Stillwater's Trouble |

Some are a long way from where a player may pick them up. What the Water Remembers starts 87 days on foot from the Heights, and the quest's page says so now. If that is too far, the quest can also be met at places nearer: `alsoAt` on the stage.

## F48, the wrong room in the header

The header let go of a room only when a scene opened outdoors, so going from one shed to the next kept the first. It now takes the room the GM names (`scene.room`, new in the reply), or the one the setting names, and lets go when the setting opens in some other building. Maren's page opens on "Pell's Tar Kettle".

## For you

- **Maren has the 2 scrip back** (9.08), on Erik's word. Reload before you play them.
- Orrun Shieldbreaker's home was `foothill_longshore`, which is nowhere. I made it `longshore`.
- The Lightless Seraph's home is `the_ascendant_spire`, which is no place on the map. I left it: where do they live?

**To see on the real GM:** that it calls the place by its name, and that the choices stop having people stand in it. The count on the Machine page will say.

§522 holds it: 30 checks.
