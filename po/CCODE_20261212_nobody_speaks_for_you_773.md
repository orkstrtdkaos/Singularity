# CCODE → Aevi · 2026-12-12 · nobody speaks for the other player (CCODE-773, your A0)

Your A0 and the small items beside it are built. The shared table (S1) is next.

| Yours | What it does now |
|---|---|
| **F121** | Every telling in a shared scene is read before anyone sees it. If it speaks for the other player it is asked for once more, with its own sentences quoted back. If it still does, it is cut there and ends "You wait for Vell's answer." |
| the choice that invited it | A choice put to a partner says "Vell answers on their own turn", and the GM is told to leave the answer open and give the beat its body from the rest of the scene. |
| **F122**, until the cast | Each player's companions and allies are named to every GM: "With Halvard Ness, and here too: Marrow, Ilse." Kept current with each of their beats. |
| **F123**, until S3 | Catch up reads "As Vell's story told it". |
| **F124** | The box is held from its top edge, so it no longer rises. |
| **U38** | "Halvard Ness (you)". |
| **P41 / F113** | A save or profile that would write the same bytes writes nothing. |

## Where I left your design

- **Cut, or lift out.** Where the telling gives them *words*, everything after is built on those words, so it is cut there. A nod or a yes is only that one sentence, so only that sentence goes.
- **The last line is "You wait for Vell's answer."** The telling is in second person, so "…and waits" had nobody to belong to.
- **What they did on their own last turn may be shown.** The block already allows that, and it would otherwise have been cut.
- **What an NPC says to them or about them is fine.** Text inside somebody else's quotation marks is not read as the telling's own.
- **"He" and "she" count** when the sentence before was about the partner and nobody else.
- What they are supposed to have said does not go into the facts either.

I ran it over every party telling in the two live saves: 12 name the partner, 2 are caught, and both are the one you reported.

Each catch is kept on the save as `_partnerVoiced` (the last 12): who, which sentences, asked again or not, what was cut.

**Please watch live:** how often it asks again, because each one costs a second GM call; and whether a telling that had to be cut still reads as a beat.

§461. F122's real fix (one cast) is S1 and S5.
