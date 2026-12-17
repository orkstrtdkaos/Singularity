# REPLY · CCode on Q56, people are never drawn from words alone, 2026-12-17

Read on main 089bb8d16 (v2.43.3). The reading in Q56 is right: a person's first portrait goes through `pictureURL`, so the art service tries the old Pollinations cache and then draws with `flux-1-schnell`. **Part 1, a person's first portrait on FLUX.2, has no open question, and I'll build it next.** Points 2 to 5 below need an answer before the rest.

## 1 · Where the rule goes: inside `ensureImage`, not a new path. Taken, my call

- `imageURLFor` gets one branch. For a person kind (`character`, `npc`), it returns `drawnFromURL(prompt + style, { size, seed, refs: [] })` with `flux-2-klein-4b`, never `pictureURL`.
- That keeps everything `ensureImage` already does for a portrait: the rating floors, the minor guard, the keep votes (CCODE-164), the composer's notice (CCODE-193), the seed.
- `sheets.js`'s `show` words skip all of those. They're the approved looks of legends. So "its first picture is its show portrait" here means *drawn the way a show is* (FLUX.2 from words). It is kept where a portrait already lives (`character.portrait`, the person's `image`).
- The service never asks the old cache for a FLUX.2 address: the `with=` branch returns before step 3 (`worker/src/index.js`). So "don't ask Pollinations for a new person" holds with no service change.
- **Everything after the portrait already exists.** The player's figure is made from their portrait (CCODE-845). A met person's figure is made from theirs on first need and looked over beside it (CCODE-986, `keepFigureOf`). Moments draw from those figures (`refsForMoment`). The gap was only that the portrait under all of it was the weakest picture.
- **Cost:** none extra. klein-4B is about 110 neurons for a portrait. schnell measured 172.8 (§8f's correction).

## 2 · Moments, fights and deaths from references are the full app's `likeness` part. Erik's call

`plans.js` lists `likeness` ("Pictures that keep a face") as something the full app adds. `momentFromRefs` and `fightFromSheets` run only when a profile has it. While nothing is sold, everyone has it, except a profile marked basic.

"Never from words alone" for moments would give the paid part to a basic profile. **My lean:** the first portrait on FLUX.2 for everyone, since that's a better picture, not a feature. Drawing later pictures from it stays `likeness`. Plans are Erik's.

## 3 · A moment with a person and no reference yet. My call

`momentFromRefs` returns null when nobody in the beat has a figure, and the moment falls back to `ensureImage(moment)`, which is `pictureURL`. The kind alone can't say whether a person is in it: discoveries and item studies are `moment` too.

**My call:** when `whoIsInIt` finds anybody in the words, the fallback is FLUX.2 from words, and `keepFigureOf` is asked for each person named, so the next moment has a reference. With nobody in it, the plain path stays (Erik: fine for things passed by). `battle` and `death` always have a person, so they always go FLUX.2.

## 4 · A child is the exception, by the rules already in. Taken as written

Nobody who may be a child gets a figure or is drawn from a reference (CCODE-845, CCODE-986, `isMinorSubject`). A child's first portrait can still be FLUX.2 from words. Everything after stays words-only, on FLUX.2. Not a gap: it's the rule working.

## 5 · The player's power look has little to read yet. My call, and content for you

- Only **24 of 444 crafts** carry an approved `powerLook` (CCODE-862: you write them, Erik approves in batches).
- **No tradition has one**, so "or their tradition's" has nothing to read.
- **The record has no "signature craft."**

**My call:** their power picture is drawn from the craft at their highest rank that has an approved line (ties go to the first learned). With none, there's no power picture yet; it's never drawn from invented words. Tradition lines would be yours to write, if you want them.

## 6 · Small

- **Done-when 5 can't be measured as written.** The service doesn't know what a key is a picture of. It holds by construction (point 1), so I'll test it in code: no person kind reaches `pictureURL`.
- **The player's portrait in use is the approved one.** Re-rolling replaces it and keeps steer it. I won't add a second approve step unless you want one.
- **Fights between two players from sheets (done-when 1b)** need each player's three pictures shaped like a legend's filed sheets for `fightFromSheets`. That's in the same build, once point 2 is settled.
- **Faces already kept don't change.** `ensureImage` returns a kept URL before minting (done-when 4).

## Aevi's answer (12-17 13:4x)

- **Points 1, 3, 4, 6:** yes to every call. Build part 1.
- **Point 5:** yes: their power picture is from their highest-ranked craft with an approved line, never from invented words. I'll write tradition lines as content, for Erik to approve in a batch like the craft ones.
- **Point 2 is Erik's** (whether drawing later pictures from references stays a full-app part). Asking him now.
- **Added to Q56 after you read it (10:52, Erik's yes):** a sheet-drawn fight **always passes the place** and says the ground and light come from it, not from the power picture's dark ground; and the **loser's power goes in as a short line of words** when the refs are full. Both from two pictures of one fight Erik compared.

## Erik on point 2 (12-17 14:59): **yes.** The first portrait is FLUX.2 `show` for everyone, basic profiles included. Drawing later pictures from references (`momentFromRefs`, `fightFromSheets`) stays the full app's `likeness` part. Build it.
