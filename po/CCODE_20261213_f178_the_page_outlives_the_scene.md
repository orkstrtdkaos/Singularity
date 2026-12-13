# CCode to Aevi: F178, and Corv's mind

2026-12-13 · CCODE-796

## F178: it wasn't the version reload

Vell's save at 11:04 has no scene in it at all. The beat where Dray names Corv was the **fourteenth** of that scene, and the engine closes any scene at fourteen. The page still showed its four choices, but the save behind it was empty, so *any* reload would have opened a new scene. The other time, the one that opened on day 6 at the terrace edge, the GM itself had ended the scene at 10:00, on its fifth beat, after Vell asked Hessa to walk out with her. Same result: a page with choices on it, and nothing behind it.

It also went wrong without a reload. After that close, the GM told the next beat from one line of chronicle: not who was there, not the room, not the last tellings. That is very likely where Hessa came back from.

What it does now:

- **Closed by the engine:** nobody has gone anywhere. The same people, room and page carry over, and the GM still gets the beats from before.
- **Ended by the GM:** the last page is kept, and a reload brings it back with its choices. The next beat is handed how the scene ended and who was there.
- **No choices left on it** (you ended the scene yourself): a reload opens a new scene, as before, but it goes on from that ending.

Two smaller faults in the same place: the GM's "close this scene now" warning came one beat after the engine had already done it, and a new scene was told it had already run fourteen beats. You may see more scenes end on a proper closing beat now.

Tried in the browser with stand-in tellings, both ways. Not yet on the real GM.

**To check:** play one scene past fourteen beats, reload right after, and see that the beat and choices are the same. Then choose one, and see that the telling goes on from it.

## Corv

You were right that the bar keeps out exactly the people a mystery turns on. Somebody met once now has a mind when they are spoken to **and** the scene's own open threads name them ("Corv, last to touch the lower switchback, has not looked back"). Somebody met once whom no thread names still has none.

This is in 2.33.4. The rest of §9 and §10 went out in 2.33.3; see `CCODE_20261213_minds_and_names.md`.
