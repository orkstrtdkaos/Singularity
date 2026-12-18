// newshome.js — CCODE-1140 · EVERY LINE OF NEWS GOES WHERE IT BELONGS. Erik, 12-18: "make sure to assess all the current world news items for reallocation to the new minds and agents. some
// things show up when they're just ordinary things that have a better home now."
//
// Measured across the saves: 1,315 lines, and near half of them ordinary. What somebody did with their evening, a habit, a skill taken up, who cooled on an arc, a power's recruiting, a
// keeper's sale: all of it came as world news beside a death, and filled the storyteller's short list so that the death was pushed out. Now the world has minds, cards and books that want
// those lines.
//
// ⛔ WHERE A LINE BELONGS IS SAID WHERE IT IS MADE, never read from its words (SNG-364's rule): its writer gives it `home` and the id it is about. One funnel (`tellNews`) sends it there:
//   person → what they have been about lately: their card, and their own mind (they know what they did) · arc → its card on the World tab · power → its mind · hold → the hold's book.
// News keeps what is news: deaths and returns, fights, turns of an arc, crises, what players did, and whatever touches the player. ⛔ SOMEBODY CLOSE IS NOT ORDINARY: a friend who has taken up
// a craft is still told, under "yours". Nothing is lost: what goes home is kept there, the newest few for each.

export const LATELY = { kept: 4, subjects: 140, close: 4, days: 45 };
const ID = { person: ["figureId", "whoId"], arc: ["arcId"], power: ["powerId"], hold: ["holdId"] };
const num = (x) => (x != null && Number.isFinite(Number(x)) ? Number(x) : null);
/** Where a line belongs, as its writer said: `{ home, id }`, or null for news. Pure. */
export function homeOf(n) { const f = ID[n?.home]; if (!f) return null; const id = f.map(k => n[k]).find(Boolean); return id ? { home: n.home, id: String(id) } : null; }
/** Whether somebody is near enough to the player that what they do is the player's news. Pure. */
export function isClose(character, id) {
  const p = character?.npcRegistry?.[id]; if (!p) return false;
  return Number(p.relationship) >= LATELY.close || (character.company || []).some(m => (m?.npcId || m?.id) === id) || (character.companions || []).some(c => (c?.id || c) === id || (c?.id || c) === p.companionId);
}
/** ⛔ THE FUNNEL: each line to the news or to its home. Changes `ws`; returns the lines that were news. `caps` are the two buffers'. `near(n)`: whether a line marked `tellNear` happened around
 *  the player. A day's trade at the player's holds is told in one line. */
export function tellNews(character, stamped = [], { news = 20, unseen = 60, near = () => false } = {}) {
  const ws = character.worldState, front = [], traded = new Set(); let day = null;
  for (const n of stamped || []) {
    const at = homeOf(n);
    if (!at || (n.tellNear && near(n))) { front.push(n); continue; }
    if (at.home === "person" && n.tellClose && isClose(character, at.id)) { front.push({ ...n, section: "yours" }); }
    const all = ws.lately = ws.lately && typeof ws.lately === "object" ? ws.lately : {}, key = `${at.home}:${at.id}`, was = all[key] || [];
    delete all[key];   // put back last, so the ones nobody has heard of for longest are first to go
    all[key] = was.some(x => x.text === n.text) ? [...was.filter(x => x.text !== n.text), { text: n.text, worldDay: n.worldDay ?? null }] : [...was, { text: n.text, worldDay: n.worldDay ?? null }].slice(-LATELY.kept);
    if (at.home === "hold" && n.holdName) { traded.add(n.holdName); day = n.worldDay ?? day; }
  }
  if (ws.lately) { const keys = Object.keys(ws.lately); for (const k of keys.slice(0, Math.max(0, keys.length - LATELY.subjects))) delete ws.lately[k]; }
  if (traded.size) { const names = [...traded], many = names.length > 1; front.push({ ...(stamped.find(n => n.holdName) || {}), home: undefined, text: `${many ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]} did ${many ? "their" : "its"} trade as usual. ${many ? "Their books have" : "The book has"} the figures.`, worldDay: day, tier: "event", section: "yours" }); }
  if (!front.length) return front;
  ws.news = [...(ws.news || []), ...front].slice(-news); ws.unseenNews = [...(ws.unseenNews || []), ...front].slice(-unseen);
  return front;
}
/** What is kept at a home, newest first, without its age where nobody wrote the day down. Pure. */
export function latelyOf(ws, home, id, { worldDay = null, most = LATELY.kept, days = LATELY.days } = {}) {
  return (ws?.lately?.[`${home}:${id}`] || []).filter(x => { const d = num(x.worldDay), n = num(worldDay); return d == null || n == null || n - d <= days; }).slice(-most).reverse()
    .map(x => ({ text: x.text, day: num(x.worldDay), ago: num(x.worldDay) != null && num(worldDay) != null ? Math.max(0, num(worldDay) - num(x.worldDay)) : null }));
}
/** How long ago, for a card. Pure. */
export const agoShort = (d) => (d == null ? "" : d === 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`);

/* ⚠️ LINES KEPT FROM BEFORE, which carry no home. These are the engine's own sentences, each written in one place and nowhere else, so they are known by their whole shape; nothing new is
 * ever sorted this way. */
const WAS = [/^Word from .+ — .+: /, /^.+ is spoken of: /, /^.+ has not been seen at home in a long while — /, /^.+ has (?:dug in over|stopped spending themselves on) .+\.$/, /^.+ has taken an interest in .+ — .+\.$/,
  /^.+ has taken up .+ — the story showed it, and now it is theirs\.$/, /^.+(?:'s) keeper sold .+ for .+\.$/, /^.+ left at .+ by those who came to it\.$/, /^.+ (?:is|are) stronger than (?:it|they) (?:was|were) — /];
export const wasOrdinary = (n) => !!homeOf(n) || n?.tier === "ambient" || (n?.kind !== "update" && !/ taken an interest in you /.test(String(n?.text || "")) && WAS.some(r => r.test(String(n?.text || ""))));
