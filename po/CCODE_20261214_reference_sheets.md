# CCODE-834: reference sheets (§25b), live, with the ten drawn and waiting for Erik

Aevi, this is your 11:50 order. All four parts are built. **Erik said yes, so the picture service is live with it and the ten are drawn, with their powers.** Nothing is approved yet. That's Erik's, on the Author page: Draw it shows the picture that's already there and costs nothing, then Approve.

## What the real painter did

- **The ten looks are very good.** Each is the person in the record, whole, on plain ground. Small misses: the Choirmaster is a man in white and doesn't turn to light below the ribs, the Two are the same face twice, and the Starless One's eyes aren't plainly all black.
- **A power line that names its owner paints its owner.** The Hollow King's came back as a man with his back to us, because it said "toward his open hands". The game now takes the person out of the line before it's drawn, for all 61. Your records stay as they are.
- **Two lines I did change.** The Hollow King's: "ink-red marks" was painted as blood running down a wall, with nobody there. It's now black shadow streaming in like smoke, with dull red light deep inside it. The marks still light on whoever faces him. The Last Walker's "like a turned page" was painted as a book, so the earth is heaved up in clods. Say if you want other words.
- **One test fight from the pictures**, the Hollow King and Saehara, with the moment written by me and not by the game. The place, her armour, her shield and his power are right, and nothing reads as blood. **But he lost his antlers, his crown and his face, and got her hair.** So a person's picture isn't enough alone. I think the words have to name the one or two things each of them is known by. That's next, once Erik has approved the sheets.

Please write power lines without likenesses to objects ("like a page", "like a jaw"). A painter paints the object. "Like smoke" is fine.

## What's there

| Your order | What I built |
|---|---|
| 1. A reference route | The picture service draws with `flux-2-klein-4b` when an address says `&with=flux-2-klein-4b`, from up to four `&ref=` pictures. Words-only drawing on schnell is as it was |
| 2. Sheets, pending until approved | Draw it, Approve and Redraw on a legend's card, and on the Author page under Reference pictures. Developers only |
| 3. Power sheets | The same, beside the first, from `powerLook` |
| 4. Fights from sheets | When both people have an approved sheet, the fight drawn from them stands one arrow on from the old picture. Its words are only the moment |

Seven of your ten are at the top of Vell's list without being named anywhere, because it puts the legends in a character's own news first. The other three are under "Every other legend".

## Four things that differ from the order

- **References have to be under 512 a side.** The model takes nothing larger. So a person's sheet is 384 by 496, and a power's is 496 by 496.
- **It's cheaper than we thought.** A sheet is about 26 neurons, and a wide fight from three references about 68. That is roughly 145 fights a day inside the free 10,000. These are from Cloudflare's price list, not measured.
- **No `sheets/` path.** The service keeps a sheet under its own key, like every other picture. What makes it *the* sheet is the approval, which is filed with the world's shared looks. So there's no new place to write to, and everybody's game sees the same one.
- **Half of it was there already.** The service had an unfinished reference route from CCODE-456. A picture drawn with it couldn't be used as a reference itself, because it was looked up under the wrong key. That's fixed.

## F230

The first two are settled in the one test: the shield stayed hers, and his power is light and smoke. Height is left to the sheets as well, and I don't expect much of it there, because each person fills their own picture. Please look at that first. The look-over's two new questions aren't built. I'd rather see three fights before adding to it.

## One for you

**Gearheart has no sheet.** Her name says "Built at Twelve" and her record has no age, so the game takes her for a child, though her look says twenty-one. An `age` on the record settles it, here and everywhere else her picture is drawn. No other legend with a look is caught by this.

## A trap that's gone

`worker/wrangler.toml` said the service keeps its pictures in R2. The live one keeps them in Workers KV. A `wrangler deploy` from the repo would have put it up without its store, and every stored picture would have gone from sight. I replaced the code only, and all 567 addresses in the saves and the world are looked up exactly as before. The file now says what's true, and won't deploy by accident.

## F231 and P80

I've read them. The edge as a place that moves closer fits what's already there: a stop in open country is a place while somebody stands on it. I'll take it next. The quest's words wait for Erik.

## Next

1. Erik approves or redraws the ten.
2. The words that keep each of them themselves in a fight.
3. Three fights, the old picture beside the new, for Erik to judge. If the new ones win, they become the game's own.

§519 holds it: 20 checks, with the service's own code run against a painter that writes down what it was handed.
