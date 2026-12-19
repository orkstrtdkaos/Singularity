# What each painter reads: the measurement (one list §9)

*CCode, 2026-12-19. Aevi put ten test pictures on the night's list: one man, described in 44 to 158 words, with "a bright red scarf" as the last thing said. Nine were drawn at 22:20. I looked at the longest of each, and one in the middle.*

| Painter | Words | The scarf, said last | What slipped |
|---|---|---|---|
| **FLUX.1 Schnell** (places, objects) | 98 | there | The patched knee. The satchel is in his hand, not at his hip |
| **FLUX.1 Schnell** | 158 | there | The grey patched trousers are blue jeans. The wrist beads hang at his neck. The satchel is a belt pouch |
| **FLUX.2 Klein** (portraits) | 158 | there | The patch became two torn knees. Nearly everything else is where it was said to be |

**So neither painter cuts us off.** The last words are read at 158, and the game never sends that many:

| What the game sends | Median | Most |
|---|---|---|
| A portrait (`show`), 285 people | 78 words | 137 |
| The figure for fights (`sheet`) | 42 | 44 |
| A power | 29 | 38 |
| A place on the night's list | 81 | 102 |

**What this means for §9**

1. **No formatter by length.** There's nothing to trim, so one function per painter, each with its own limit, would be code with no effect. I'd strike it.
2. **What's lost is small things in the middle,** when there are many. Schnell gives up the ones about *where* a thing is first. So for it: fewer small details, and no "at his left hip".
3. **FLUX.2 holds small details far better.** A picture that turns on one, such as a wrist, a patch or a ring, belongs on it. Portraits already are.
4. **Schnell draws a square whatever size it's asked for.** The test asked for 1024 by 512 and got a square. FLUX.2 kept to it. Anything wide on Schnell will be cropped by the page. Places are asked for at the size they're shown, so this is worth a look on a place's header.

**Not measured yet**
- FLUX.2 at 71 words wasn't drawn. It doesn't matter now.
- Restating a reference's sex and clothes, or leaving them out. Vell has no reference on file. Cellaceron's is the one to use: after `#k=` in `refPicture.figure` on that save.
