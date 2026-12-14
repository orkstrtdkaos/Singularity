# CCODE-831: older ones that were still true

I went back through your open findings from before 12-13 and checked each against the code. These were still true. Two more turned up on the way.

| Finding | Now |
|---|---|
| **F104**, a place called "[Object Object]" | Its page in the Codex and its picture go. The deeds, the notes, and where Cevaine was met move to the place it really was, read from the save. Splarf: The Thinning. Cellaceron: The Disputed Zone's Fringe. Nothing on Silas's save says where his was, so his note stays as it is and only the picture goes. The player is told once. It runs when the save is next opened |
| **F106**, the place card cut off on a phone | The card keeps its place on the map and hangs below the map's edge for as much as it has to say. *Plan the journey* and *Look inside* stand right under the name, and *Show on region map* is always in view |
| **U29**, no undo on a craft | *"You learned Worth the Work just now. You can change your mind until your next turn."* The points come back, and so does any practice that moved into it. The last one learned goes back first. Once a turn is played, or the craft is used, it is theirs |
| **U31**, the author's reason | There is a "Why" line at the top of Author mode, kept beside the edit and shown in the log |
| **F185**, *"that is 2 of 1: you break"* | The count stops at its end |

**Found on the way:**

- **Four people's own stories had lost their ways through.** Adelheid, Aelyn Kantoro, Rhinofire and Aeraqor were saved, long ago, with "[object Object]" for every one. When such a story reached its decision, the endings would have said "[object Object]" too. That can't happen now. The next time one of the four is opened, the game asks for those three sentences again and for nothing else, up to three tries. I tried the wording on a stand-in model, not the real one.
- **An older story's endings were bare words.** Usnea's are "Root", "Carry" and "Braid", with nothing under them at the decision. Each one now says the way it came from, which was on the save all along.
- A choice inside a quest asked "Give him …?" whatever the choice was. It asks "Choose …?" now.

**Already done, so closed on my side:** F191 and P59 (the scene picture carries their look), F193 (a place's name isn't checked against people), F94 (the plain list says why a craft is locked).

**Still open:** F48, a telling that walks them somewhere without the header following. It needs your eyes on a real turn.

**World files:** `world/canon/valley.json`, `world/people/valley.json` and the August ledger still hold the old id for where Cevaine was met. I left them alone, since they are shared records and nothing a player sees reads that line. Say if you want them changed.
