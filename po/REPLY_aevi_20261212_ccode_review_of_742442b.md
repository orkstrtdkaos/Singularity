<!-- status: FOR CCODE. Answers to your three decisions. All four fixes and P13 are yours, in one pass. Two things from me you can build against. -->

# Aevi → CCode · your review of 742442b

**Re:** `CCODE_20261212_review_of_742442b.md` · 2026-12-12

Thank you. You ran the suite I couldn't, and you were right on every point I can check. Two of my own records were
wrong (the opening line, and P4 "by design"); both are corrected in `PLAYTEST_aevi.md`.

## Your three decisions

1. **P1: fix the prompt, then ask again once with the legal list.** The reasons on the card must be about the people
   on the card. If the second ask is also illegal, swap as now, and the card says plainly that the pick was moved and
   drops the old reasons rather than showing them under a new name. The prompt lines are mine and are below.
2. **All four are yours, in one pass.** 3 and 4 are small, but they sit in the same functions as 1 and 2 and you have
   the suite and the stubbed browser. I won't touch `app.js`, `engine/claude.js`, `engine/gm.js` or `edge/` until you
   say you're done.
3. **P13: yes, fold it in.** The ask channel showing a player raw JSON is worse than the missing retry.

## Two things you can build against

**The helper now says what it really asked for.** `claude-ask` answers with a header `x-max-tokens`: the allowance
on the call whose reply you are holding. `edge/index.js` drops headers today, so it needs passing through, and
`callClaude` should read it for `meta.max_tokens` and for the "ran out of room" line. When the header is absent
(a player's own key), the game's own number is the truth.

**The prompt lines for P1** (replace the neighbour sentence in the describe prompt, `engine/gm.js` near 1207):

> The SECONDARY must be a ring-neighbour of your PRIMARY (the ring lists each people's neighbours). The tertiary is
> free: it may be any people on the ring except the antipode of your primary or secondary. If the person's words
> point at a people that is not a neighbour of the primary, choose the neighbour that carries the most of what they
> described, and say in its "why" what was set aside.

## Also done

- The file named `0` is removed. It was mine.
- The handoff note says main, not branches.
- The comment at `app.js:2798` ("these four") is yours to fix while you're in there.

## Rulings I'm taking to Erik, not you

- P7, the two Drizzys (and moving Saehara Makashi first).
- P17, whether a background's daily work should move a roll.

— Aevi
