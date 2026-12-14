/* Singularity — engine/wares.js
 *
 * CCODE-828 (SPEC_aevi_agent_architecture §19b): A SHOP STAYS, AND WHAT IT SELLS MOVES ON.
 * "You can come back to a place and find the same shops and people running them, but the wares have shifted." (Erik, 2026-12-14)
 *
 * A shop is a place within a place whose name says so: one play has met (`placeMemory.<place>.subPlaces`), or one drawn on the authored ground. What it carries is in rules/wares.json, by kind.
 * ⛔ NOTHING IS STORED AND NOBODY IS ASKED. Today's shelves are worked out from the shop, the day and the season, so the same day always shows the same shelves, and a month away is a month of turnovers.
 * ⛔ THERE IS NO SHOP SCREEN (economy.json, `tradersNotShops`). The GM has the list and the price; the trader says them.
 * Only what the character bought is kept (`sold`, on the place within the place), until the wares turn over.
 */
import { priceLine, regionDemand } from "./economy.js";
import { stems } from "./truth.js";

const arr = x => (Array.isArray(x) ? x : []);
const bare = s => String(s || "").toLowerCase().replace(/[^\p{L}\s'’-]/gu, " ").replace(/\s+/g, " ").trim();
/** A number from a string: the same one every time. Pure. */
export function seedOf(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; }

/** What kind of shop a name says it is, or null. "The Amber Wayhouse — Upstairs Room" is the room. Pure. */
export function shopKind(name, doc) {
  const own = bare(String(name || "").split(/\s+[—–]\s+/).pop());
  return own ? arr(doc?.kinds).find(k => new RegExp(`(?:^|[^\\p{L}])(?:${k.find})(?:$|[^\\p{L}])`, "iu").test(own)) || null : null;
}
/** THE SHOPS OF A PLACE: `{key, name, kind, slug, seen, sold}`, those met in play and those on the authored ground. The character's own room is no shop, whatever they do in it. Pure. */
export function shopsAt(character, placeId, { doc = null, layouts = null } = {}) {
  const subs = Object.entries(character?.placeMemory?.[placeId]?.subPlaces || {}).map(([slug, s]) => ({ slug, name: s?.name, seen: s?.lastSeen ?? null, sold: s?.sold || null })), known = new Set(subs.map(s => bare(s.name)));
  const drawn = arr(layouts?.[placeId]?.sites).filter(s => s?.name && !known.has(bare(s.name))).map(s => ({ slug: null, name: s.name, seen: null, sold: null }));
  const mine = bare(character?.name).split(" ").filter(w => w.length > 2), theirs = s => bare(s.name).split(/[^\p{L}]+/u).some(w => mine.includes(w));
  return [...subs, ...drawn].filter(s => !theirs(s)).map(s => ({ ...s, kind: shopKind(s.name, doc), key: `${placeId}:${bare(s.name)}` })).filter(s => s.kind);
}
/** WHO KEEPS IT: somebody last seen in this place whose role says they keep a shop of this kind, and names it when there are several; or whose name is on the door. Null when nobody has said. Pure. */
export function keeperOf(character, placeId, shop) {
  const here = Object.values(character?.npcRegistry || {}).filter(n => n?.name && n.lastSeen?.locationId === placeId), door = bare(shop.name), words = stems(shop.name).filter(w => w.length > 2);
  const onDoor = here.find(n => bare(n.name).split(" ").some(w => w.length > 3 && new RegExp(`(?:^| )${w}(?:'s|’s|s')?(?: |$)`).test(door))); if (onDoor) return onDoor;
  const says = n => bare([n.role, n.title].filter(Boolean).join(" ")), keeps = here.filter(n => arr(shop.kind?.keeper).some(k => new RegExp(`(?:^|[^\\p{L}])${k}(?:$|[^\\p{L}])`, "u").test(says(n))));
  return keeps.find(n => stems(says(n)).filter(w => words.includes(w)).length >= Math.min(2, words.length)) || (keeps.length === 1 ? keeps[0] : null);
}

/** Which turnover a day falls in. Each shop turns on its own days. Pure. */
export const turnOf = (shop, day) => Math.floor((Number(day) + (seedOf(shop.key) % (shop.kind.turns || 1))) / (shop.kind.turns || 1));
const LIKELY = { abundant: 2, ordinary: 1, scarce: 0.45, absent: 0 };
const inSeason = (w, season) => !w.seasons || !season || w.seasons.includes(String(season).split("-").pop());
/** A market is several shops under one sky. */
const poolOf = (kind, doc) => (arr(kind.wares).length ? kind.wares : arr(doc?.mix).flatMap(id => arr(doc.kinds.find(k => k.id === id)?.wares)));
function drawn(shop, turn, { season, regionId, economy, doc }) {
  const pool = poolOf(shop.kind, doc).filter(w => inSeason(w, season)).map(w => {
    const local = w.goods ? regionDemand(economy, regionId, w.goods) : null, like = local ? (local.need === "none" ? 0 : LIKELY[local.scarcity] ?? 1) : 1;
    return { w, at: like ? Math.pow((seedOf(`${shop.key}|${turn}|${w.name}`) + 1) / 4294967297, 1 / like) : -1 };   // a draw without putting back, weighted by how much of it this country has
  }).filter(x => x.at >= 0).sort((a, b) => b.at - a.at).map(x => x.w);
  return pool.filter((w, i) => pool.findIndex(x => x.name === w.name) === i);
}
/** TODAY'S SHELVES: `{always, wares}`. ⛔ After a turnover at least one thing is different. What was bought is gone until the next one. Pure. */
export function waresOf(shop, { day = 0, season = null, regionId = null, economy = null, doc = null } = {}) {
  const at = { season, regionId, economy, doc }, n = doc?.show || 4, turn = turnOf(shop, day), now = drawn(shop, turn, at), was = new Set(drawn(shop, turn - 1, at).slice(0, n).map(w => w.name));
  let wares = now.slice(0, n); if (wares.length && now.length > n && wares.every(w => was.has(w.name))) wares = [...wares.slice(0, n - 1), now.find(w => !was.has(w.name)) || now[n]];
  const sold = shop.sold?.turn === turn ? new Set(arr(shop.sold.names)) : new Set();
  return { always: arr(shop.kind.always), wares: wares.filter(w => !sold.has(w.name)), turn };
}
/** What is there today and wasn't on `since`, and the other way about. Null on the same shelves. Pure. */
export function shifted(shop, since, day, at = {}) {
  if (since == null || day == null || turnOf(shop, since) === turnOf(shop, day)) return null;
  const a = waresOf({ ...shop, sold: null }, { ...at, day: since }).wares.map(w => w.name), b = waresOf(shop, { ...at, day }).wares.map(w => w.name);
  return { fresh: b.filter(x => !a.includes(x)), gone: a.filter(x => !b.includes(x)) };
}
/** The character has one of them now: it is off the shelf until the wares turn over. Changes the save; returns the ware's name, or null. */
export function takeFromShelf(character, placeId, slug, itemName, at = {}) {
  const sub = character?.placeMemory?.[placeId]?.subPlaces?.[slug], shop = sub && shopsAt(character, placeId, at).find(s => s.slug === slug); if (!shop || at.day == null) return null;
  const want = new Set(stems(itemName)), { wares, turn } = waresOf(shop, at), hit = want.size ? wares.find(w => { const k = stems(w.name), both = k.filter(x => want.has(x)).length; return both > 0 && both >= Math.min(2, k.length, want.size); }) : null; if (!hit) return null;
  sub.sold = { turn, names: [...(sub.sold?.turn === turn ? arr(sub.sold.names) : []), hit.name] }; return hit.name;
}

const BUYING = /\b(?:buy|buys|buying|bought|purchase|haggle|shop|shops|shopping|wares|stock|market|trade|trader|sell|sells|selling|price|prices|browse|what (?:do|does) (?:you|he|she|they) have)\b/i;
/** FOR THE GM: the shop they stand in, name, or mean to buy from, with today's shelves and prices, what has changed since they were in it, and who keeps it. After some days away, a line for each other shop here they know. Null when nothing calls for it. Pure. */
export function waresForGM(character, { placeId = null, day = null, since = null, season = null, regionId = null, economy = null, effects = [], doc = null, layouts = null, standingIn = null, setting = "", words = "" } = {}) {
  const shops = day == null || !doc ? [] : shopsAt(character, placeId, { doc, layouts }); if (!shops.length) return null;
  const at = { day, season, regionId, economy, doc }, said = bare(`${setting} ${words}`), named = s => said.includes(bare(s.name).replace(/^the /, "")), inIt = s => !!standingIn?.name && bare(standingIn.name) === bare(s.name);
  let near = shops.filter(s => inIt(s) || named(s)); if (!near.length && BUYING.test(words)) near = shops; near = near.sort((a, b) => Number(inIt(b)) - Number(inIt(a))).slice(0, 2);
  const price = w => { const p = priceLine({ worth: w.worth, goods: w.goods }, regionId, { economy, effects }); return p && p.price != null ? `${w.name} (${p.text})` : w.name; }, list = l => l.map(price).join("; ");
  const keeper = s => { const k = keeperOf(character, placeId, s), under = k && /['’]s (?:second|apprentice|assistant|boy|girl|hand|clerk|helper)\b/i.test(`${k.role || ""} ${k.title || ""}`); if (under) return `where you find ${k.name} (${k.role || k.title})`; if (!k) return `nobody has been named as its keeper: when one is seen, give them a name, and the role "${s.kind.keeper[0] || "keeper"}, ${s.name}"`; const away = since != null && day - since >= 7 && seedOf(`${s.key}|behind|${turnOf(s, day)}`) % 4 === 0; return `kept by ${k.name}${away ? ", and today somebody else minds it for them: an apprentice, or one of the family" : ""}`; };
  const full = near.map(s => { const w = waresOf(s, at), last = s.seen ?? since, sh = last != null && last < day ? shifted(s, last, day, at) : null;
    return `- ${s.name}, ${s.kind.label}, ${keeper(s)}.${w.always.length ? ` Always: ${list(w.always)}.` : ""} Today: ${w.wares.length ? list(w.wares) : "the shelves are bare till the next load"}.${sh && (sh.fresh.length || sh.gone.length) ? ` Since ${character?.name || "the character"} was last in it, on day ${last}: new: ${sh.fresh.join("; ") || "nothing"}. Gone: ${sh.gone.join("; ") || "nothing"}.` : ""}`; });
  const rest = since != null && day - since >= 1 ? shops.filter(s => !near.includes(s) && s.slug && shifted(s, s.seen ?? since, day, at)).slice(0, 3).map(s => { const k = keeperOf(character, placeId, s); return `- ${s.name} is where it was${k ? `, and ${k.name} is still there` : ""}. Its wares have turned over.`; }) : [];
  return full.length || rest.length ? [...full, ...rest].join("\n") : null;
}
