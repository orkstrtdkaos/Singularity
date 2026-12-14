# The game's picture service (CCODE-454)

Pollinations began charging on 2026-09-19 and answers every **new** picture with `500 Insufficient balance`.
This Worker re-exposes the same address shape on our own host, keeps every picture it ever serves, and draws
the ones nobody can give us any more.

```
GET https://singularity-art.orkstrtdkaos.workers.dev/prompt/<encoded prompt>?width=&height=&seed=&nologo=true
```

The order is the whole design:

1. **the store** — R2 (`PICTURES`) or Workers KV (`PICTURES_KV`), keyed by what the picture *is*
   (`prompt|width|height|seed`, never the cache-buster);
2. **preserve first** — on a miss it asks the **old** address, rebuilt exactly (same path, same query, `_cb`
   kept), and keeps those bytes: the picture the players already know, pixel for pixel. 279 of the game's 498
   pictures still answered on 2026-09-19 and will not forever;
3. **draw** — Workers AI `flux-1-schnell`, 4 steps, seeded, and only for the game (`DRAW`/`GAME_ORIGINS`),
   because drawing spends the account's daily neurons and this address is public.

### A picture drawn from pictures (CCODE-834)

```
GET …/prompt/<words>?width=384&height=496&seed=&nologo=true&with=flux-2-klein-4b
GET …/prompt/<words>?width=1024&height=512&seed=&nologo=true&with=flux-2-klein-4b&ref=<key>&ref=<key>&ref=<key>
```

`with` draws with FLUX.2, which keeps to the size and the seed it is given. `ref`, up to four times, is a picture
to draw from: the key of one in the store (every answer carries its own as `x-picture-key`), or its address.
Each must be smaller than 512 by 512. `engine/sheets.js` makes these addresses: a legend's reference pictures
first, and then a fight from the two of them.

What it costs, measured on the account on 2026-12-14: about 105 neurons a sheet (it is charged as a whole 1024 by 1024,
however small it is) and about 117 for a fight from three references. One of the game's own pictures (`flux-1-schnell`)
is 173. The 10,000 free ones are counted over the last 24 hours, so they are about 58 of the game's pictures, and then
every request is refused with error 4006 until the oldest of them are a day old.

A body under 1,000 bytes is never stored and never returned as a picture: a short 200 is the cache poison
SNG-435 exists to undo. Every refusal says what happened in words `engine/art.js` can read.

**No secret lives here.** R2 and Workers AI are *bindings*, so this file can be deployed from the dashboard
and read by anyone without giving anything away.

## Deploying

**A new version of the running service: replace the code and nothing else.** The live one keeps its pictures in Workers KV.
From the dashboard: Workers & Pages → `singularity-art` → Edit code → paste `src/index.js` → Deploy. Or the API's
`PUT …/workers/scripts/singularity-art/content`, which leaves the bindings as they are. Then fetch a picture that is already
stored and see `x-picture: kept`. `npx wrangler deploy` sets the bindings too, from `wrangler.toml`, so it refuses until
the KV namespace's id is filled in there.

A service put up from nothing also needs Settings → Bindings: the KV namespace as `PICTURES_KV` (or an R2 bucket as
`PICTURES`), Workers AI as `AI`, and the vars `DRAW` and `GAME_ORIGINS`.

## The store

The live one is Workers KV. A picture it has just stored can take a minute to be found if somebody asked for it just before.

R2 is the better fit (binary objects, no per-value cap, no daily write cap) but needs an R2 subscription on the
account. Workers KV is inside the free Workers plan, and its limits — 1,000 writes a day, 25 MB a value — are
above what this needs (a picture is ~40 KB; the busiest day the game has ever had was 126 pictures).
