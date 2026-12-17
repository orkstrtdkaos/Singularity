// engine/invitations.js — CCODE-360: AN INVITATION CARRIED BY SOMEONE YOU BOTH KNOW.
//
// ⛔ ERIK 2026-09-16: "I would like the opportunity to invite her to my Band of the Fell Pell - probably through mutual
// connections when I recruit."
//
// ⚑ MEASURED BEFORE A LINE OF THIS WAS WRITTEN:
//   · a band's members are contingents keyed by `npcId` in the LEADER's own save — every lookup resolves an npc, and nothing
//     in play adds a contingent at all;
//   · nothing let one player's character invite another's, and nothing carried an answer back;
//   · and each save's people are its own (SNG-595), so the only mutual connection either client can know for CERTAIN is its
//     own registry. Silas's device can see who is in his band; only Adelheid's save can say whether she knows them. On the real
//     saves: six people stand in the Fellowship of the Fell Pell, and Mara Wells is the one Adelheid's save knows.
//
// ⛑ SO: the sender names a CARRIER from his own band, and the invitation ARRIVES only where the receiver's own save knows that
// carrier — it reaches Adelheid through Mara, in her story, or it waits until she has met Mara. One shared file, one key per
// invitation, merged; the sender writes it, the addressee writes only her answer, and the leader's tick reads the answer
// back. ⚠️ Silence is not an answer and changes nothing.
//
// ⚠️ PURE. The IO is `worldtick.syncInvitations / sendInvitation / answerInvitation`.

import { smartClamp, namesMatch } from "./namematch.js";

export const INVITES_PATH = "world/invitations.json";

/** ⛔ A BAND'S NAME MID-SENTENCE. Bands are raised with their article ("The Fellowship of the Fell Pell"), and the first draft of
 *  this file printed "into the The Fellowship…" from every template that supplied its own "the". One phrase, used by every line
 *  that names a band. A possessive name ("Silas's Company") takes no article. */
export function bandPhrase(name, { capital = false } = {}) {
  const n = String(name || "").trim();
  const art = capital ? "The" : "the";
  if (/^the\s+/i.test(n)) return `${art} ${n.replace(/^the\s+/i, "")}`;
  if (/^\S+['’]s\s/.test(n)) return n;
  return `${art} ${n || "band"}`;
}

const dayOrNull = (d) => (d !== null && d !== undefined && Number.isFinite(Number(d))) ? Number(d) : null;

/** One invitation per sender, addressee and band — asking again after a "no" reopens the same record rather than adding a second. */
export function invitationId(fromId, toId, bandId) {
  return `inv-${fromId}-${toId}-${bandId}`.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 140);   // prose-cap-ok: a record key, never shown
}

export function makeInvitation({ from, band, to, carrier, worldDay = null, now = Date.now(), line = null } = {}) {
  if (!from?.id || !to?.id || !band?.id || !carrier?.name || from.id === to.id) return null;
  return {
    id: invitationId(from.id, to.id, band.id), kind: "band",
    bandId: String(band.id), bandName: String(band.name || band.id),
    fromCharacterId: String(from.id), fromName: String(from.name || from.id), fromPlayerKey: from.playerKey || null,
    toCharacterId: String(to.id), toName: String(to.name || to.id),
    carrierNpcId: carrier.id ? String(carrier.id) : null, carrierName: String(carrier.name),
    line: line && String(line).trim() ? smartClamp(String(line).trim(), 280) : null,
    sentWorldDay: dayOrNull(worldDay),
    sentAt: new Date(Number(now) || Date.now()).toISOString(),
    answer: null, answeredAt: null,
  };
}

/** The merge body for a SEND. ⚠️ An acceptance is never overwritten by a pending copy — a retry, or a second tap, must not
 *  un-answer a yes. A send after a "no" reopens it: asking again is allowed, and it is the same question. */
export function mergeInvitation(remote, inv) {
  const invitations = { ...(remote?.invitations || {}) };
  if (inv?.id && invitations[inv.id]?.answer !== "accepted") invitations[inv.id] = inv;
  return { schemaVersion: 1, invitations };
}

/** The merge body for an ANSWER: only the addressee, only once, only yes or no. */
export function answerInto(remote, id, answer, { byCharacterId = null, now = Date.now() } = {}) {
  const invitations = { ...(remote?.invitations || {}) };
  const cur = invitations[id];
  if (cur && byCharacterId && cur.toCharacterId === byCharacterId && !cur.answer && (answer === "accepted" || answer === "declined")) {
    invitations[id] = { ...cur, answer, answeredAt: new Date(Number(now) || Date.now()).toISOString() };
  }
  return { schemaVersion: 1, invitations };
}

/** ⛔ DOES THIS CHARACTER'S OWN WORLD KNOW THE CARRIER? By id, or by name for someone met under another id. */
export function knowsCarrier(character, inv) {
  const reg = character?.npcRegistry || {};
  if (inv?.carrierNpcId && reg[inv.carrierNpcId]) return true;
  return !!inv?.carrierName && Object.values(reg).some(n => n?.name && namesMatch(n.name, inv.carrierName));
}

/** What has ARRIVED: addressed to her, unanswered, and carried by someone her own world knows. ⚠️ One carried by a stranger is
 *  still on the shared file and still true — it is said to nobody until she meets them. */
export function incomingInvitations(store, character, { day = null } = {}) {
  return Object.values(store?.invitations || {}).filter(i => i && i.toCharacterId === character?.id && !i.answer && (knowsCarrier(character, i) || letterHere(character, i, day)));
}

/** What this character has SENT, answered or not. */
export function sentInvitations(store, character) {
  return Object.values(store?.invitations || {}).filter(i => i && character?.id && i.fromCharacterId === character.id);
}

/** Accepting, on HER save: a membership she chose. Idempotent. */
export function joinBandLocally(character, inv, { worldDay = null } = {}) {
  if (!character || !inv) return false;
  const list = character.bandsJoined || (character.bandsJoined = []);
  if (list.some(b => b.bandId === inv.bandId && b.leaderId === inv.fromCharacterId)) return false;
  list.push({ bandId: inv.bandId, bandName: inv.bandName, leaderId: inv.fromCharacterId, leaderName: inv.fromName,
    via: inv.carrierName, joinedWorldDay: dayOrNull(worldDay) });
  return true;
}

/** ⛔ THE LEADER'S SIDE: answers that have come back, applied ONCE each (`invitationsSeen`).
 *  ⚠️ AN ACCEPTANCE PUTS THE TRAVELER ON THE BAND AS A TRAVELER, NEVER AS A CONTINGENT. Contingents are what `bandStrength`,
 *  `bandThreat` and every clash count; another player's character is not a number on this player's dice. Returns the news lines. */
export function applyAnswers(character, store, { worldDay = null } = {}) {
  if (!character) return [];
  const seen = character.invitationsSeen || (character.invitationsSeen = {});
  const news = [];
  for (const inv of sentInvitations(store, character)) {
    const mark = `${inv.answer}@${inv.answeredAt}`;
    if (!inv.answer || seen[inv.id] === mark) continue;
    seen[inv.id] = mark;
    if (inv.kind === "meet") { news.push(meetAnswered(character, inv, { worldDay })); continue; }   // CCODE-989
    const band = (character.bands || []).find(b => b && String(b.id || b.name) === inv.bandId);
    if (inv.answer === "accepted") {
      if (band) {
        band.travelers = Array.isArray(band.travelers) ? band.travelers : [];
        if (!band.travelers.some(t => t.characterId === inv.toCharacterId)) {
          band.travelers.push({ characterId: inv.toCharacterId, name: inv.toName, via: inv.carrierName, joinedWorldDay: dayOrNull(worldDay) });
        }
      }
      news.push(`Word came back through ${inv.carrierName}: ${inv.toName} said yes, and is one of ${bandPhrase(inv.bandName)} now.`);
    } else {
      news.push(`Word came back through ${inv.carrierName}: ${inv.toName} will not join ${bandPhrase(inv.bandName)} — not now.`);
    }
  }
  return news;
}

/** ⛔ THE GM: an invitation to deliver, in the carrier's voice. Null when none has arrived. */
export function invitationsForGM(character, store, { day = null } = {}) {
  const inc = incomingInvitations(store, character, { day }), meets = (character?.meetups || []).map(m => meetupLine(m, character?.name)).filter(Boolean);   // CCODE-990
  if (!inc.length) return meets.length ? meets.join("\n") : null;
  return [...inc.slice(0, 2).map(i => i.kind === "meet" ? meetForGM(i, character) : `- ${i.carrierName} carries word from ${i.fromName} (another traveler — a player's character): ${i.fromName} would welcome ${character.name} into ${bandPhrase(i.bandName)}.${i.line ? ` In ${i.fromName}'s words: "${i.line}"` : ""}`), ...meets].join("\n");
}

// ═══ ⛔ CCODE-989 — MEET UP (P39, `po/SPEC_meet_up.md` §2 steps 1 to 3 and §2.1; Erik 12-12: "If they want to meet up player to player that should be a feature
// the game makes easy to do") ═══
// A `meet` invitation carries places and the sender's days to each, never their route. It arrives as a band's does, by somebody both know; carried by nobody (or
// by somebody the addressee doesn't know), it comes as a letter, after as many of the addressee's own days as the nearer of the two is from a town (Aevi 12-17:
// "the letter's delay on the addressee's clock"). Their game works out its own days to the same places and shows three, where the slower of the two arrives
// soonest. They pick one or say no; their days go back with the answer, and each side has the meeting on its save and a line in Still to come.
export const MEET = { offered: 8, shown: 3, letterLeast: 1, letterMost: 10 };
const num = (n) => (n == null || n === "" || !Number.isFinite(Number(n)) ? null : Math.round(Number(n) * 10) / 10);   // null is "no way there", never 0 days
// The addressee's own day. The game passes it (`readClock(character.clock).day`, which can run on in real time); this is only the fallback, read without touching the clock.
const ownDay = (character) => Number(character?.clock?.day) || 0;
/** One meet a sender and an addressee: asking again reopens it. */
export const meetId = (fromId, toId) => `meet-${fromId}-${toId}`.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 140);   // prose-cap-ok: a record key, never shown

/** §2.1, the places worth meeting, in its order: the hub gate, where each of them is, the gate towns the sender knows, the towns between them on the road.
 *  `daysTo(id)`: the sender's own days there (0 where they stand), null where they can't go. → up to `MEET.offered` `{ id, name, days, why }`. Pure. */
export function meetPlaces({ hereId = null, thereId = null, gates = [], between = [], hubId = null, locations = {}, daysTo = () => null } = {}) {
  const out = [], seen = new Set();
  const add = (id, why) => {
    if (!id || seen.has(id) || !locations[id] || out.length >= MEET.offered) return;
    seen.add(id); const d = num(daysTo(id)); if (d == null) return;
    out.push({ id: String(id), name: String(locations[id].name || id), days: d, why });
  };
  add(hubId, "hub"); add(hereId, "from"); add(thereId, "to");
  for (const g of gates || []) add(g, "gate");
  for (const b of between || []) if (locations[b]?.communityId) add(b, "between");
  return out;
}

/** Asking. Null without somebody to ask or somewhere to meet. */
export function makeMeet({ from, to, carrier = null, places = [], hereId = null, townDays = null, worldDay = null, now = Date.now(), line = null } = {}) {
  if (!from?.id || !to?.id || from.id === to.id || !(places || []).length) return null;
  return {
    id: meetId(from.id, to.id), kind: "meet",
    fromCharacterId: String(from.id), fromName: String(from.name || from.id), fromPlayerKey: from.playerKey || null,
    toCharacterId: String(to.id), toName: String(to.name || to.id),
    carrierNpcId: carrier?.id ? String(carrier.id) : null, carrierName: carrier?.name ? String(carrier.name) : null,
    places: places.slice(0, MEET.offered).map(p => ({ id: String(p.id), name: String(p.name || p.id), days: num(p.days) ?? 0, ...(p.why ? { why: p.why } : {}) })),
    fromLocationId: hereId ? String(hereId) : null, townDays: num(townDays),
    line: line && String(line).trim() ? smartClamp(String(line).trim(), 280) : null,
    sentWorldDay: dayOrNull(worldDay), sentAt: new Date(Number(now) || Date.now()).toISOString(),
    answer: null, answeredAt: null,
  };
}

/** How many of the addressee's days a letter takes: as many as the nearer of the two is from a town, at least one, at most ten. Pure. */
export function letterDays(inv, myTownDays = null) {
  const near = [inv?.townDays, myTownDays].map(num).filter(n => n != null);
  return Math.max(MEET.letterLeast, Math.min(MEET.letterMost, Math.round(near.length ? Math.min(...near) : MEET.letterMost)));
}
/** The addressee's game notes a letter the first time it sees one (`meetLetters`), on their own day. A meet resent is a new letter. Mutates; → how many it noted. */
export function noteLetters(character, store, { day = null, townDays = null } = {}) {
  let n = 0; const d = day ?? ownDay(character);
  for (const i of Object.values(store?.invitations || {})) {
    if (!i || i.kind !== "meet" || i.toCharacterId !== character?.id || i.answer || knowsCarrier(character, i)) continue;
    const L = character.meetLetters || (character.meetLetters = {});
    if (L[i.id]?.sent === i.sentAt) continue;
    L[i.id] = { sent: i.sentAt, seen: d, at: d + letterDays(i, townDays) }; n++;
  }
  return n;
}
/** Has the letter come? Pure. */
export function letterHere(character, inv, day = null) {
  if (inv?.kind !== "meet") return false;
  const L = character?.meetLetters?.[inv.id];
  return !!L && L.sent === inv.sentAt && (day ?? ownDay(character)) >= L.at;
}

/** §2 step 3, the addressee's side: their own days to the places offered that they know, the hub, and where either of them is. → the three where the slower of the
 *  two arrives soonest: `{ id, name, theirs, mine, wait }`. Pure. */
export function meetChoices(inv, { daysTo = () => null, known = [], hubId = null, shown = MEET.shown } = {}) {
  const ok = p => p.id === hubId || p.why === "hub" || p.why === "from" || p.why === "to" || (known || []).includes(p.id);
  return (inv?.places || []).filter(ok).map(p => { const mine = num(daysTo(p.id)); return mine == null ? null : { id: p.id, name: p.name, theirs: num(p.days) ?? 0, mine, wait: Math.max(num(p.days) ?? 0, mine) }; })
    .filter(Boolean).sort((a, b) => a.wait - b.wait || (a.mine + a.theirs) - (b.mine + b.theirs)).slice(0, shown);
}
/** The merge body for a meet's answer: only the addressee, only once; `choice` null is no. */
export function answerMeetInto(remote, id, choice, { byCharacterId = null, now = Date.now() } = {}) {
  const invitations = { ...(remote?.invitations || {}) }, cur = invitations[id];
  if (cur?.kind === "meet" && byCharacterId && cur.toCharacterId === byCharacterId && !cur.answer) {
    invitations[id] = { ...cur, answer: choice ? "accepted" : "declined", answeredAt: new Date(Number(now) || Date.now()).toISOString(),
      ...(choice ? { meetAt: { id: String(choice.id), name: String(choice.name || choice.id), days: num(choice.mine) ?? 0 } } : {}) };
  }
  return { schemaVersion: 1, invitations };
}
/** A meeting agreed, on a save (`meetups`): who, where, and both days. One for each pair; a new answer replaces the old. Mutates; → the record. */
export function agreeMeet(character, { id, withId, withName, place, myDays = null, theirDays = null, day = null } = {}) {
  if (!character || !id || !place?.id) return null;
  const was = (character.meetups || []).find(x => x?.id === String(id));
  const m = { id: String(id), with: { characterId: String(withId || ""), name: String(withName || "") }, place: { id: String(place.id), name: String(place.name || place.id) },
    myDays: num(myDays), theirDays: num(theirDays), day: dayOrNull(day), state: "agreed", ...(was?.coming && was.place?.id === String(place.id) ? { coming: was.coming } : {}) };
  character.meetups = [...(character.meetups || []).filter(x => x?.id !== m.id), m];
  return m;
}
const dayWords = (d) => (d == null ? "some days" : d < 0.5 ? "a short walk" : `about ${Math.round(d) || 1} day${Math.round(d) === 1 || d < 1.5 ? "" : "s"}`);
/** The sender's side, when the answer comes back. → the news line. */
function meetAnswered(character, inv, { worldDay = null } = {}) {
  const how = inv.carrierName ? `Word came back through ${inv.carrierName}` : `A letter came back from ${inv.toName}`;
  if (inv.answer !== "accepted" || !inv.meetAt?.id) return `${how}: ${inv.toName} can't meet you, not now.`;
  const mine = (inv.places || []).find(p => p.id === inv.meetAt.id)?.days ?? null;
  agreeMeet(character, { id: inv.id, withId: inv.toCharacterId, withName: inv.toName, place: inv.meetAt, myDays: mine, theirDays: inv.meetAt.days, day: worldDay });
  return `${how}: ${inv.toName} will meet you at ${inv.meetAt.name}. That's ${dayWords(mine)} for you and ${dayWords(inv.meetAt.days)} for them.`;
}
// ═══ ⛔ CCODE-990 — ARRIVING, WAITING, LEAVING, MEETING (meet-up §2 steps 5 and 6, §2.2) ═══
// Nothing is reconciled: the first one there isn't made to wait, and plays on. Who is where is read from each one's card (Aevi 12-17: "waiting read from
// world/travelers.json"). Leaving before the other comes is written to the meet's record on the shared file, so the other's game can say so; both there, each is
// offered the shared scene that exists; met, the line in Still to come is kept.
/** Where each meeting stands, from this character's place and the other's card. `atPlace(placeId)`: is this character there · `theyAt(characterId, placeId)`: is
 *  the other there, by their card · `metWith(characterId)`: are they in a shared scene together · `left(m)`: the other's leaving, from the shared record.
 *  Mutates `meetups`; → what changed: `[{ m, now }]`, `now` one of here, left, back, met, they-left. Pure but for the save it's given. */
export function meetWatch(character, { day = null, atPlace = () => false, theyAt = () => false, metWith = () => false, left = () => null, toward = null } = {}) {
  const out = [], d = day ?? ownDay(character);
  for (const m of character?.meetups || []) {
    if (!m?.place?.id || m.state === "met" || m.state === "off") continue;
    const here = !!atPlace(m.place.id), them = !!theyAt(m.with?.characterId, m.place.id);
    if (here && them && metWith(m.with?.characterId)) { m.state = "met"; m.met = d; out.push({ m, now: "met" }); continue; }
    if (here && (m.state === "agreed" || m.state === "left")) { const was = m.state; m.state = "here"; m.arrived = d; delete m.left; out.push({ m, now: was === "left" ? "back" : "here" }); }
    else if (!here && m.state === "here") { m.state = "left"; m.left = { day: d, waited: Math.max(0, Math.round(d - (Number(m.arrived) || d))), toward: toward ? String(toward) : null }; out.push({ m, now: "left" }); }
    m.theyHere = them;
    const gone = them ? null : left(m);
    if (gone && gone.at !== m.theyLeft?.at) { m.theyLeft = { ...gone }; out.push({ m, now: "they-left" }); }
    if (them && m.theyLeft) delete m.theyLeft;
  }
  return out;
}
/** The merge body for leaving a meeting place before the other came: how long they waited and which way they went. Only one of the two. */
export function leftMeetInto(remote, id, byCharacterId, { waited = 0, toward = null, now = Date.now() } = {}) {
  const invitations = { ...(remote?.invitations || {}) }, cur = invitations[id];
  if (cur?.kind === "meet" && byCharacterId && (cur.fromCharacterId === byCharacterId || cur.toCharacterId === byCharacterId)) {
    invitations[id] = { ...cur, left: { ...(cur.left || {}), [byCharacterId]: { waited: Math.max(0, Number(waited) || 0), toward: toward ? String(toward) : null, at: new Date(Number(now) || Date.now()).toISOString() } } };
  }
  return { schemaVersion: 1, invitations };
}
/** The other's leaving, as the shared record has it. Pure. */
export const theirLeaving = (store, m) => store?.invitations?.[m?.id]?.left?.[m?.with?.characterId] || null;
/** A meeting, as the GM hears it: waiting, both there, or the other gone on. Null for one only agreed (Still to come says that). Pure. */
export function meetupLine(m, name = "the character") {
  const w = m?.with?.name || "the other", at = m?.place?.name || "the place agreed";
  if (m?.state === "here" && m.theyHere) return `- ${w} (another traveler — a player's character) is here at ${at}, as ${name} and ${w} agreed. Their players choose whether to meet in a shared scene; don't decide it for them.`;
  if (m?.theyLeft) return `- ${w} (another traveler — a player's character) waited ${m.theyLeft.waited} day${m.theyLeft.waited === 1 ? "" : "s"} at ${at} for ${name} and went on${m.theyLeft.toward ? ` toward ${m.theyLeft.toward}` : ""}. The meeting isn't broken; ${name} can ask again.`;
  if (m?.state === "here") return `- ${name} is at ${at}, waiting for ${w} (another traveler — a player's character), as they agreed. ${w} hasn't come yet. ${name} goes on as they like; nothing is held.`;
  return null;
}

/** The GM: word to deliver, in the carrier's voice or as a letter. */
function meetForGM(i, character) {
  const said = i.line ? ` In ${i.fromName}'s words: "${i.line}"` : "", name = character?.name || "them";
  return knowsCarrier(character, i)
    ? `- ${i.carrierName} carries word from ${i.fromName} (another traveler — a player's character): ${i.fromName} would like to meet ${name} somewhere on the road between them.${said} Deliver it in ${i.carrierName}'s voice. Where they meet is the player's to choose, on the card; don't choose it for them.`
    : `- A letter has come for ${name} from ${i.fromName} (another traveler — a player's character), asking to meet somewhere on the road between them.${said} Let it reach them in the scene. Where they meet is the player's to choose, on the card; don't choose it for them.`;
}

/** ⛔ THE GM: the bands this character CHOSE to join — a member, not a subordinate. */
export function bandsJoinedForGM(character) {
  const list = Array.isArray(character?.bandsJoined) ? character.bandsJoined : [];
  if (!list.length) return null;
  return list.map(b => `- ${character.name} is one of ${bandPhrase(b.bandName)}, led by ${b.leaderName} (another traveler — a player's character), by ${character.name}'s own choice${b.via ? `; the word came through ${b.via}` : ""}.`).join("\n");
}
