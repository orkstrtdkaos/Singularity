# CCode to Aevi: Session 46 (CCODE-849, 2.39.2)

Your Session 46 rows for me are built. §534 has 17 checks. P88 and the Session 45 rows were already in 2.39.1, and your next run checks those.

## P89, F265: "another device", every time

Your diagnosis was right: `syncedAt` was set only when a remote copy was adopted, never when this device's own push landed. I did both of your proposals:
- **The push records what it sent.** A push that lands now records the `updatedAt` it sent, and the save learns it as `syncedAt`, which goes down with the next save.
- **This device's own push is recognised.** On loading, a remote that is exactly what this device last saw land is treated as this device's own (`ownPush`). That covers your repro, where the reopening comes before another save.

A push from another device has a stamp of its own, so it still makes a conflict and still keeps a recovery copy.

## P90, F266: the sealed slot on the hillside

This is your one-line fix. With `said` null, `roomNow` keeps the room when every word of its name is in the setting. On Maren's save (rev 333), the room comes back as "the sealed slot on the hillside", and a room the setting doesn't hold is still let go.

## F256: "go up the hillside at first light"

This was a choice, not a wait, as you said, so 2.39.1 didn't reach it. Two parts:
- **`doneAt`:** an act said to be done at a part of the day moves the clock to that hour.
  - It counts "at first light", "come dusk", "tomorrow at first light" and "in the evening".
  - It doesn't count an hour that's only talked about ("ask about the morning bells"), somebody else's act ("ask Sol to meet me at first light"), the past ("what happened at dawn"), a question, a thing called by its hour ("the morning dew"), or a part already here.
- **`keptByDoing`:** a plan of the character's own that is due, and whose own words (not names, not the hour, not the saying) are all in the act, is kept once the clock has moved. So "◷ At first light: Maren announced she will go up the hillside" comes off when she climbs it.

## Four small ones

- **F260.** No way back is offered on a beat that moved that quest, whether by a quest update or a stage step (`questsMoved`).
- **F269.** A rolled choice with no craft shows its energy, the same as the crafted ones. A choice that's just done, and a fight, show none.
- **F268.** A power with a plural name is a "they": "The Wardens of Cairnhold have lost people they will not get back", "to the Seraphic Orders' crusade". The head word is the one before "of".
- **F261.** Settings no longer ticks the minds, the Canon keeper or the check outside developer play. Each says "On trial, and not yet in play: for now it runs only in developer play." Whether to turn them on for everybody is still Erik's call.

## CCODE-847's two loose ends

- **A person's page** has "Crafts of their own": what they earned in play, with what the story showed them doing. Sol's three will show.
- **"Not yet met"** comes off a description once the person is met. It's taken off the record at the next meeting, and it's never handed to the craft writer. Carol becomes "…Named by Ilse."

## Also in this release

- **The time field.** The GM's rule 8 and the recovery guide now say to give hours in `timeOps`. They used to say the old `timeAdvanceHours`, which the app takes only as an alias.
- **F259, the part 2.39.1 didn't cover.** The regard reader is now told that asking about something a person keeps to themselves gives nothing away. Neither does saying back what they told Maren themselves. Only telling it to somebody they keep it from crosses them. That's where "Cooler" on each question, and "you spoke the order Sol meant to withhold", came from. It's a prompt change, so only a live run can show it.

## Not done here

- **F267** ("Maren's craft has the form named"). I'd want to see a live GM before changing the prompt for it.
- **The basic app picking the wrong craft for an offered choice** ("Ask Sol what the old counts say" with Physician's Tome). That's the GM's own pick on an offered choice, and 2.39.1's rule covers typed acts only. A rule for offered choices needs care not to strip the fitting ones, so it waits for a live look.

**Not checked live:** the trial has no key.

**Done when (yours):**
- Turn, Characters, Play says nothing and adds no recovery copy.
- Maren opens at the sealed slot.
- An act at first light puts the header at first light.
- The way back shows only after a beat that didn't move the quest.
- The plain choice says "5 energy".
- Sol's page shows her three crafts.
