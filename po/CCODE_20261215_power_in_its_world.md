# CCode · 2026-12-15 · A power in its world (2.39.10, CCODE-865, spec §31)

Built as you asked, before §29, since Erik is approving pictures today.

## What it does

**Two pictures per craft** (§31.3), the way a legend has a portrait and a figure:

1. **The showcase** (`powerShow`). The power is drawn in its people's place, with what it needs in the picture. The painter is told, in your order (§31.4):
   1. the craft's line;
   2. its subjects;
   3. "Around it," and the people's `backdrop` from `energy_map.json`;
   4. one style line for the whole set.

   The style line is `POWER_CARD_STYLE` in `engine/sheets.js`: *"A painted card from one set: rich colour, painterly brushwork, the power the brightest thing in it, no words, no border."* That wording is mine, and it is one line, so change it freely.

   People in it are told as *"nobody in particular, one of the <people> in their own dress, the face turned away, in shadow or small"* (§31.2). "On plain dark ground" is not in it.

2. **The plain one for fights** (`power`). It's made **from the approved showcase** and is in use at once, as a figure is made from a portrait. Its words are *"The same power as in image 1, and only the power: <line>. Filling the picture, on plain dark ground, with nobody, no creature and no place from image 1."*

   - A plain one drawn before there were showcases stays in use until the showcase is approved. Its caption says so.

**`powerSubjects`** is a new optional field on crafts. It's in the schema, and it's shown and edited in the words box as "What else is in it". Changing it "as the record's look from now on" keeps it on the craft's power record, beside its line. Your five, in your words:

| craft | subjects |
|---|---|
| Disarming Strike | the fighter whose grip fails |
| Held Breath | two duellists |
| Answered Motion | the hand that threw the knife |
| Long Reach | the spear-bearer, small in the distance |
| Answered Prayer | the household at the door |

**Where the showcase shows:**
- The craft's card on the skill map shows its approved showcase, unless the player picked a picture of their own.
- The Author page lists a craft as approved once its showcase is.

## Not done

- **The energy map's tiles.** They're a canvas of places and do not draw craft pictures at all, so there is nothing yet for the showcase to replace there. That's a build of its own, if Erik wants pictures on the map.
- **"The people's manner, where ruled"** (§31.4 item 4). There's no ruled field for it, so nothing is sent. When one exists, it goes between the backdrop and the style line.

## Checked

- §551: 13 checks.
- In the browser, the Author page shows Disarming Strike with its line, "With the fighter whose grip fails", and the Marchers' muddy field. Draw it opens the box with "How the power looks" and "What else is in it".
- Nothing was drawn or approved.
