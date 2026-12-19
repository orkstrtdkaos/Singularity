// subject.js — CCODE-1144 · WHAT IS THIS? ONE ANSWER, WHEREVER IT IS ASKED (Aevi's Q66, step (b)). Erik, 12-18: "when i click on a place, a person, etc... i get the same picture for that
// thing and it's description - likely a codex single source." He agreed to the whole of her proposal at 12:59.
//
// A person's card took whichever record answered first. Measured over the saves: 189 people met, 142 of them with a codex page, and for those the card showed the last two facts of it and never
// said who they were; 69 cards had one line. Now every record of somebody is read, in one order, by one function, and a card is a view of what it returns:
//   `line`  who or what it is, in a line, the same on every surface
//   `look`  what one would see: the words its picture is drawn from
//   `parts` WHAT YOU KNOW (this character's own codex, first because it is theirs) · BETWEEN YOU · WHAT THE WORLD SAYS (the roster's account, last)
// ⛔ It tells only what this character could know (`whois.js`'s rule): nothing here reads a record's hidden fields. The picture is the one helper for its kind (CCODE-1141). Pure.

import { whoIs, placeIs } from "./whois.js";
import { canonicalPersonId } from "./npcs.js";
import { factParts, fullerFacts } from "./codex.js";
import { normName } from "./namematch.js";
import { craftInWords } from "./skillglass.js";   // CCODE-1168: what a craft's numbers mean, said once

export const SUBJECT = { facts: 4, look: 200 };
const said = (x) => String(x ?? "").replace(/\s+/g, " ").trim();
const stop = (t) => (t && !/[.!?…]$/.test(t) ? `${t}.` : t);
const same = (a, b) => { const x = normName(a), y = normName(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };
/** A first sentence, cut at a word where there is none. */
function first(v, max = SUBJECT.look) { const t = said(v); if (!t) return ""; const i = t.search(/[.!?](\s|$)/); if (i > 0 && i < max) return t.slice(0, i + 1); return t.length <= max ? stop(t) : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`; }
const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
/** The codex page on something, by its id, by what it is about, or by its name. Pure. */
export function topicFor(character, { ids = [], label = null, kind = null } = {}) {
  const T = character?.codex?.topics || {}, fits = (t) => !kind || !t?.kind || t.kind === kind;
  for (const id of ids) if (id && T[id]) return { id, topic: T[id] };
  const hit = Object.entries(T).find(([, t]) => t && ids.includes(t.entityId)) || (label ? Object.entries(T).find(([, t]) => fits(t) && normName(t?.label) === normName(label)) : null);
  return hit ? { id: hit[0], topic: hit[1] } : null;
}
const factsOf = (topic, not = []) => fullerFacts(topic?.facts).map(f => { const p = factParts(f), t = said(p.text).replace(/^\[[^\]]*\]\s*/, ""); return t ? (p.away ? `While you were away: ${t}` : t) : ""; }).filter(t => t && !not.some(n => same(n, t))).slice(-SUBJECT.facts).map(t => stop(cap(t)));

/** A person, from every record there is of them. Null when nobody here has heard of them. Pure. */
export function personSubject(id, { character = {}, content = {}, ws = {}, roster = [], label = null, lookNow = null } = {}) {
  const page0 = topicFor(character, { ids: [id], label }), metId = canonicalPersonId(character, { npcId: id, entityId: page0?.topic?.entityId || id, label: label || page0?.topic?.label || null }), met = metId ? character?.npcRegistry?.[metId] : null;
  const ids = [...new Set([id, metId, page0?.topic?.entityId].filter(Boolean))], fig = roster.find(f => ids.includes(f?.id)) || null, own = ids.map(i => content.npcs?.[i] || content.companions?.[i] || content.companions?.[String(i).replace(/^companion-/, "")]).find(Boolean) || null;
  const name = met?.name || fig?.name || page0?.topic?.label || own?.name || label, page = page0 || topicFor(character, { ids, label: name, kind: "person" }), topic = page?.topic || null;
  if (!met && !fig && !topic) return null;
  const role = [met?.role, fig?.role, own?.role].map(said).find(Boolean) || "", about = [topic?.summary, met?.description, fig?.signature].map(v => first(v)).find(Boolean) || "";
  const line = role ? stop(cap(role)) : about || factsOf(topic)[0] || "Somebody you have met.", look = first([lookNow?.(metId || fig?.id || id), met?.appearance, fig?.appearance, own?.appearance].map(said).find(Boolean) || "");   // CCODE-1153: how they look in the form they are in
  const told = [line, look], keep = (xs) => xs.map(said).filter(t => t && !told.some(x => same(x, t)) && (told.push(t), true));
  const world = fig ? (whoIs(fig.id, "figure", { ws, content, character: {}, roster })?.lines || []) : [];
  const parts = [
    { head: "What you know", lines: keep([role ? about : "", ...factsOf(topic, told), ...(topic ? [] : [first(met?.description)])]) },
    { head: "Between you", lines: keep([met?.statusNote ? stop(cap(said(met.statusNote))) : "", met?.lastSeenDay != null ? `Last seen on day ${met.lastSeenDay}.` : ""]) },
    { head: "What the world says", lines: keep(world) },
  ].filter(p => p.lines.length);
  const card = fig ? whoIs(fig.id, "figure", { ws, content, character, roster }) || {} : {};
  return { id: metId || fig?.id || id, kind: "person", label: name, line, look, parts, lines: [line, look, ...parts.flatMap(p => p.lines)].filter(Boolean), codexId: page?.id || null,
    // what the one picture is drawn from
    role: role || null, tradition: fig?.tradition || met?.tradition || null, appearance: card.appearance || said(met?.appearance || met?.imagePrompt || met?.form) || null, gender: fig?.gender || met?.gender || met?.pronouns || null, dead: !!card.dead, deathAppearance: card.deathAppearance || null };
}
/** A place: what it looks like, what this character knows of it, and what the map says. Null for one nobody has heard of. Pure. */
export function placeSubject(id, { character = {}, content = {} } = {}) {
  const loc = content.locations?.[id]; if (!loc) return null;
  const line = first(loc.appearance || loc.descriptionSeed || loc.encounterFlavor) || `${loc.name}.`, page = topicFor(character, { ids: [id], label: loc.name, kind: "place" }), map = (placeIs(id, { content, character })?.lines || []).filter(t => !same(t, line)), visit = /^You (?:have stood|know of it)/;
  const parts = [{ head: "What you know", lines: factsOf(page?.topic, [line]) }, { head: "You and it", lines: map.filter(t => visit.test(t)) }, { head: "On the map", lines: map.filter(t => !visit.test(t)) }].filter(p => p.lines.length);
  return { id, kind: "place", label: loc.name || id, line, look: "", parts, lines: [line, ...parts.flatMap(p => p.lines)], codexId: page?.id || null };
}
/* ⛔ CCODE-1168 (Aevi's Q66, step (d)): FOUR KINDS HAD NO CARD AT ALL. A craft's name in a telling, a quest's, a people's and a power's were plain words; each answers now, from the record that is already kept of it. */
/** The opening of something: its first sentence, and the next when that is only a word or two ("Raising."). Anything in brackets that is the catalogue talking to itself is left out. */
const opening = (v, max = 320) => { const t = said(v).replace(/\s*\([^()]*_[^()]*\)/g, ""), one = first(t, max); return one.length >= 24 || one.length >= t.length ? one : first(t.slice(one.length).trim(), max) ? `${one} ${first(t.slice(one.length).trim(), max)}` : one; };
/** A craft: what it is, what its numbers mean, and whether this character holds it. `catalog` is the game's, with their own made ones in it. Pure. */
export function craftSubject(id, { character = {}, content = {}, catalog = null } = {}) {
  const c = (catalog || content.abilities || {})[id]; if (!c?.name) return null; const held = (character?.abilities || []).find(a => a?.abilityId === id), people = content.traditionIndex?.byId?.[c.tradition]?.name || null;
  const line = opening(c.description || c.plainly) || `${c.name}.`, rank = held ? (c.tree || []).find(r => Number(r?.rank) === Number(held.level)) : null;
  const parts = [{ head: "You and it", lines: held ? [`You hold it at rank ${held.level || 1}${rank?.name ? `, ${rank.name}` : ""}.`, first(rank?.grants, 220)].filter(Boolean) : ["You don't hold it."] }, { head: "What its numbers mean", lines: craftInWords(c) }, { head: "Whose it is", lines: [people ? `A craft of ${people.replace(/^The /, "the ")}${c.tier ? `, tier ${c.tier}` : ""}.` : "", c.notFor ? `Not for: ${opening(c.notFor, 240).replace(/^[A-Z](?![A-Z])/, x => x.toLowerCase())}` : ""].filter(Boolean) }].filter(p => p.lines.length);
  return { id, kind: "craft", label: c.name, line, look: "", parts, lines: [line, ...parts.flatMap(p => p.lines)], codexId: null };
}
/** A quest of theirs: what it's about, where it stands, and how it ended when it has. Pure. */
export function questSubject(id, { character = {}, quests = null } = {}) {
  const q = (quests || character?.quests || []).find(x => x?.id === id); if (!q) return null; const at = (q.stages || [])[q.stageIndex || 0], over = !["active", "available", "returning", "travelling"].includes(String(q.status || "active")), ending = over ? (q.outcomes || []).find(o => o?.id === q.outcomeId || o?.name === q.outcomeName) : null;
  const line = first(q.premise || q.summary || q.description, 320) || stop(said(q.title)); const parts = [{ head: over ? "How it ended" : "Where it stands", lines: over ? [stop(said(q.outcomeName || ending?.name || (q.status === "failed" ? "It failed" : "It is done"))), first(ending?.summary)].filter(Boolean) : [at ? stop(said(at.objective || at.name)) : "", (q.stages || []).length > 1 ? `Part ${Math.min((q.stageIndex || 0) + 1, q.stages.length)} of ${q.stages.length}.` : ""].filter(Boolean) }, { head: "Lately", lines: (q.progress || []).slice(-2).map(t => stop(said(typeof t === "string" ? t : t?.text))).filter(Boolean) }].filter(p => p.lines.length);
  return { id, kind: "quest", label: said(q.title) || id, line, look: "", parts, lines: [line, ...parts.flatMap(p => p.lines)], codexId: null };
}
/** One of the peoples: who they are, how it looks where they live, their craft, and how they think of this character. Pure. */
export function peopleSubject(id, { character = {}, content = {} } = {}) {
  const t = content.traditionIndex?.byId?.[id]; if (!t?.name) return null; const line = stop(cap(said(t.civilization).replace(/^The [^—]+ — /, "").replace(/^who /, "people who "))) || `${t.name}.`, opp = content.traditionIndex.byId?.[t.opposite || t.ring?.antipode], d = Number(character?.peopleDisposition?.[id]) || 0, own = character?.domains?.primary === id;
  const region = (content.regions || []).find(r => (r.regionId || r.id) === t.region)?.name || null, page = topicFor(character, { ids: [id], label: t.name });
  const parts = [{ head: "What you know", lines: factsOf(page?.topic, [line]) }, { head: "You and them", lines: [own ? "They are your own people." : "", d >= 3 ? "They think well of you." : d > 0 ? "They have begun to like what they hear of you." : d <= -3 ? "They think badly of you." : d < 0 ? "They have heard things of you they don't like." : ""].filter(Boolean) },
    { head: "What the world says", lines: [t.craft ? `Their craft is ${t.craft}.` : "", region ? `They live in ${region}.` : "", t.aesthetic ? `Where they live: ${stop(said(t.aesthetic))}` : "", opp?.name ? `Furthest from them, on the other side of the world: ${opp.name.replace(/^The /, "the ")}.` : ""].filter(Boolean) }].filter(p => p.lines.length);
  return { id, kind: "people", label: t.name, line, look: "", parts, lines: [line, ...parts.flatMap(p => p.lines)], codexId: page?.id || null };
}
/** A power that holds ground: what it is, where it sits, and what makes it notice somebody. ⛔ Only what anybody there could tell you: never what it wants in secret, nor its plans. Pure. */
export function powerSubject(id, { character = {}, content = {} } = {}) {
  const p = (content.powers && (Array.isArray(content.powers) ? content.powers.find(x => x?.id === id) : content.powers[id])) || null; if (!p?.name) return null; const seat = content.locations?.[p.seat]?.name || null, lead = content.npcs?.[p.leader]?.name || null, page = topicFor(character, { ids: [id], label: p.name });
  const line = opening(p.plainly || p.descriptionSeed || p.description) || stop(cap(`${/^[aeiou]/i.test(said(p.kind)) ? "an" : "a"} ${said(p.kind || "power").replace(/_/g, " ")}`)); const parts = [{ head: "What you know", lines: factsOf(page?.topic, [line]) }, { head: "What the world says", lines: [seat ? `It sits at ${seat}.` : "", lead ? `${lead} leads it.` : "", p.wantsFromYou ? `What it asks of people who cross its ground: ${stop(said(p.wantsFromYou).replace(/^./, x => x.toLowerCase()))}` : ""].filter(Boolean) }].filter(x => x.lines.length);
  return { id, kind: "power", label: p.name, line, look: "", parts, lines: [line, ...parts.flatMap(x => x.lines)], codexId: page?.id || null };
}
/** The kinds with no card, and why. */
const NO_CARD = Object.freeze({ thread: "an open question is a sentence, and no name stands for it: it is on the card of the place it was left open at" });
/** ⛔ THE ONE DOOR. `kind` is what the name was taken for; a person is a person whichever list they were found in. A kind with no subject yet answers as `whoIs` does, with its lines as one part. Pure. */
export function subjectOf(id, kind, ctx = {}) {
  if (kind === "place") return placeSubject(id, ctx);
  if (NO_CARD[kind]) return null;
  const four = { craft: craftSubject, quest: questSubject, people: peopleSubject, power: powerSubject }[kind]; if (four) return four(id, ctx);
  const topic = ctx.character?.codex?.topics?.[id], person = ["figure", "npc", "person"].includes(kind) || (kind === "codex" && (topic?.kind === "person" || !!ctx.character?.npcRegistry?.[topic?.entityId || id]));
  if (kind === "codex" && topic?.kind === "place") { const at = [topic.entityId, id].find(x => ctx.content?.locations?.[x]) || Object.values(ctx.content?.locations || {}).find(l => l?.name && normName(l.name) === normName(topic.label))?.id; if (at) return placeSubject(at, ctx); }
  // CCODE-1168: a page on a faction is about a power or a people the world already keeps; its card and its page say what the record says
  if (kind === "codex" && topic && !["person", "place"].includes(topic.kind)) { const same = (x) => [topic.entityId, id].includes(x?.id) || normName(x?.name) === normName(topic.label), P = Object.values(ctx.content?.powers || {}).find(same), T = P ? null : Object.entries(ctx.content?.traditionIndex?.byId || {}).find(([tid, t]) => same({ id: tid, name: t?.name }) || normName(t?.name) === normName(`The ${topic.label}`)); if (P) return powerSubject(P.id, ctx); if (T) return peopleSubject(T[0], ctx); }
  const s = person ? personSubject(id, { ...ctx, label: topic?.label || null }) : null; if (s) return s;
  const k = whoIs(id, kind, ctx); return k ? { ...k, line: k.lines[0] || "", look: "", parts: k.lines.length > 1 ? [{ head: "", lines: k.lines.slice(1) }] : [] } : null;
}
