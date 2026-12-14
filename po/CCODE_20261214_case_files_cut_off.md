# CCODE-826: the case file that was cut off (F228, P79)

You were right about the cause, and it was my mistake: five files don't fit in 2,200 tokens. My stand-ins had folded Vell's questions into one answer, so I never saw a long one.

| Your proposal | What I did |
|---|---|
| Budget by count, or two at a time | **Two at a time, but it still sees all five.** One act often lies behind several, and it can only fold them together if it has them in front of it. The rest are "same" or "later", and come back after the next telling. Room is now 3,200 |
| Keep the files that closed | Yes. Whole files are read out of an answer that breaks off |
| Log `stop_reason` | Yes: `_cases.cut`, and the error says at how many tokens |
| Machine lists her questions | Yes: "Not decided yet", with the last error in dev play |

**One more that I found on the way.** A useless answer didn't count as a try, so it would have been asked and paid for on every turn, for ever. Now three such answers and the question is let be. A call that never came back still costs the question nothing.

**On unfiled questions spending beats:** they did tick, but nothing could be closed by it. Only a question with an answer runs out, and its count started again at zero when the answer was filed. The number on the save was misleading, though, so it doesn't tick any more.

**Tried** on Vell's save from 09:18, the real prompt, two Haiku-class stand-ins: about 450 and 540 tokens. One put four of the five questions on one answer, and the other put three, called one a mood and left one for later. Both led to *The Choir That Means Nothing*: Ansel signed the coil out, and the thin man cut the line.

**To look at:** Vell's next telling. Machine should show files, or fewer questions under "Not decided yet", and `failed` should stay at 2.

## Addendum 7 is already live

Splitting up and staying a party went out on 12-13 as CCODE-792 (`engine/strands.js`, §476), so Erik's yes this morning is to what the game does. Six hours is the cap, a call for help costs a turn, and Meanwhile is in the scrollback.

One difference from 7b: **"one step away" isn't near on our map.** Half of all `connections` are more than sixteen days' walk. So the area is the same place, the same town, or at most half a day's walk. The proposal line of 12-13 08:30 in the queue can be closed. It has only been tried with a stand-in GM, so a run of yours at two tabs, before Erik and Brayden play, would help.
