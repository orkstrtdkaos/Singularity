// ═══ ⛔ CCODE-996 — AN EMERGENCY IS A RECORD, AND IT STAYS OPEN (spec §33.3, §33.6 issue 5; Q12 step 5's second half) ═══
// §33.3: "Someone acts against the character or what's theirs: an attack, a theft, a betrayal, a friend taken, a home struck, a curse laid. The telling goes
// short and fast and breaks into whatever they were doing. The choices are all responses, with a clock the player can see. The free-text box stays. The
// emergency stays open until it's handled or lost, and the next turn doesn't drift back to the market. At a party table, every member's screen gets the alarm."
// ⛔ WHAT OPENS ONE IS A RECORD, NEVER A GUESS: a strike the storyteller brings (`newEncounter` with `strike: true`), or its own `emergencyOps` open, which must
// name what is at stake: their health, a thing they carry, a person they know, a holding they hold. A stake the record doesn't have is refused.
// ⛔ IT CLOSES ONE OF THREE WAYS: the fight it opened ends (won is handled, anything else lost); the storyteller sends `over` (handled or lost); the clock runs
// out, and then it's lost. ⛔ LOST CHANGES SOMETHING, through the record's own fields: health falls, the thing is gone, the person is taken, the holding drops
// a rung. A clock that runs out can't end in a sentence that changes nothing. A fight that was lost has already cost what it cost.
export const EMERGENCY = { turns: 3, most: 6, kept: 6, hurt: 0.25 };
const arr = (v) => (Array.isArray(v) ? v : []);
const plain = (s, n = 140) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t; };
const low = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const KINDS = new Set(["health", "item", "person", "holding"]);

/** ⛔ Find the stake in the record, or say why it isn't there. → { stake } | { refused }. Pure. */
export function stakeIn(character, s) {
  const kind = KINDS.has(s?.kind) ? s.kind : null, name = plain(s?.name || "", 80), want = low(name);
  if (!kind) return { refused: `an emergency names what is at stake: health, item, person or holding` };
  if (kind === "health") { const n = Number(s.amount); return { stake: { kind, ...(Number.isFinite(n) && n > 0 ? { amount: Math.round(n) } : {}) } }; }
  if (!want) return { refused: `name the ${kind} at stake` };
  if (kind === "item") { const it = arr(character?.inventory).find((i) => low(i?.customName || i?.name) === want || low(i?.name) === want); return it ? { stake: { kind, name: it.customName || it.name } } : { refused: `they carry nothing called ${name}` }; }
  if (kind === "person") { const [id, p] = Object.entries(character?.npcRegistry || {}).find(([k, v]) => low(v?.name) === want || low(k) === want) || []; return p && !/^dead/i.test(p.status || "") ? { stake: { kind, id, name: p.name } } : { refused: `nobody they know is called ${name}` }; }
  const h = arr(character?.holdings).find((x) => low(x?.name) === want || low(x?.id) === want);
  return h ? { stake: { kind, id: h.id, name: h.name || h.id } } : { refused: `they hold nothing called ${name}` };
}
/** The stake in plain words. Pure. */
export const stakeSaid = (s) => (!s ? "" : s.kind === "health" ? "their life and health" : s.kind === "person" ? s.name : s.kind === "holding" ? `${s.name}, their holding` : s.name);

/** ⛔ Open one. One at a time: while one is open, another isn't opened (its starter is told as part of the first). Changes `character.plotBoard`.
 *  → the record, or `{ refused }`. */
export function openEmergency(character, { what, by = null, stake, turns = EMERGENCY.turns, fight = false, from = "told" } = {}, { beat = null, day = null } = {}) {
  const pb = character.plotBoard = character.plotBoard || {};
  if (pb.emergency) return { refused: `one is already open: ${pb.emergency.what}` };
  if (!plain(what)) return { refused: "say what is being done to them" };
  const st = stakeIn(character, stake); if (st.refused) return st;
  const n = Math.max(1, Math.min(EMERGENCY.most, Math.round(Number(turns) || EMERGENCY.turns)));
  pb.emergency = { what: plain(what), by: by ? plain(by, 60) : null, stake: st.stake, left: n, turns: n, fight: !!fight, from, opened: beat ?? pb.beat ?? 0, day, fresh: true };   // `fresh`: the telling that opened it doesn't count down
  return pb.emergency;
}
/** ⛔ Close it: handled or lost. Lost applies the stake (unless a fight already paid it). Changes `character`. → { how, what, lost } */
export function closeEmergency(character, how, { day = null, beat = null, paid = false } = {}) {
  const pb = character?.plotBoard, e = pb?.emergency; if (!e) return null;
  const h = how === "handled" ? "handled" : "lost", lost = h === "lost" && !paid ? loseStake(character, e, { day }) : null;
  pb.emergency = null;
  pb.emergencies = [...arr(pb.emergencies), { what: e.what, by: e.by, how: h, ...(lost ? { lost } : {}), at: beat ?? pb.beat ?? 0, day }].slice(-EMERGENCY.kept);
  return { how: h, what: e.what, by: e.by, stake: e.stake, lost };
}
/** What losing does, through the record's own fields. Changes `character`. → what changed, in words, or null. */
export function loseStake(character, e, { day = null } = {}) {
  const s = e?.stake; if (!s) return null;
  if (s.kind === "health") {
    const max = Number(character.maxHealth) || Number(character.health) || 0, cut = Math.max(1, s.amount || Math.round(max * EMERGENCY.hurt));
    const was = Number(character.health) || 0; character.health = Math.max(1, was - cut);
    return `${was - character.health} health lost`;
  }
  if (s.kind === "item") {
    const i = arr(character.inventory).findIndex((x) => (x?.customName || x?.name) === s.name || x?.name === s.name);
    if (i < 0) return null;
    character.inventory.splice(i, 1);
    return `${s.name} is gone${e.by ? `, taken by ${e.by}` : ""}`;
  }
  if (s.kind === "person") {
    const p = character.npcRegistry?.[s.id]; if (!p) return null;
    p.questState = "taken"; p.questNote = plain(`${e.what}${e.by ? `, by ${e.by}` : ""}`, 200);
    return `${s.name} was taken`;
  }
  const h = arr(character.holdings).find((x) => x?.id === s.id); if (!h) return null;
  const C = ["failing", "strained", "holding", "thriving"], at = C.indexOf(h.condition);
  if (at > 0) h.condition = C[at - 1];
  h.history = [...arr(h.history), { day, what: plain(`struck: ${e.what}${e.by ? `, by ${e.by}` : ""}`, 200), condition: h.condition }];
  return `${s.name} was struck${at > 0 ? `, and is ${h.condition} now` : ""}`;
}
/** ⛔ One telling passes. A live fight holds the clock (it has its own); otherwise it counts down, and at nought the emergency is lost. Changes `character`.
 *  → the close when it closed, else null. */
export function emergencyTick(character, { fightLive = false, opened = false, day = null, beat = null } = {}) {
  const e = character?.plotBoard?.emergency; if (!e) return null;
  if (character.status === "dead") return closeEmergency(character, "lost", { day, beat, paid: true });   // CCODE-1147 (Aevi's Q68, O): nothing of theirs is still at stake in it
  if (opened) return null;
  if (e.fresh) { delete e.fresh; return null; }   // the telling that opened it doesn't count down
  if (fightLive) return null;
  e.left = Math.max(0, (Number(e.left) || 0) - 1);
  return e.left <= 0 ? closeEmergency(character, "lost", { day, beat }) : null;
}
/** The storyteller's ops: open one, or say it's over. Changes `character`. → { opened, closed, refused: [] } */
export function applyEmergencyOps(character, ops, { beat = null, day = null } = {}) {
  const out = { opened: null, closed: null, refused: [] };
  for (const o of arr(ops).slice(0, 3)) {
    const op = String(o?.op || "").toLowerCase();
    if (op === "open") { const r = openEmergency(character, { what: o.what, by: o.by, stake: o.stake, turns: o.turns }, { beat, day }); if (r?.refused) out.refused.push(r.refused); else out.opened = r; }
    else if (op === "over") { if (!character?.plotBoard?.emergency) { out.refused.push("no emergency is open"); continue; } out.closed = closeEmergency(character, o.how === "handled" ? "handled" : "lost", { beat, day }); }
    else out.refused.push(`"${op}" isn't an emergency op: open or over`);
  }
  return out;
}
/** ⛔ The storyteller's slot while one is open. Pure. */
export function emergencySlot(e) {
  if (!e) return "";
  return `${e.what}${e.by ? `, by ${e.by}` : ""}. At stake: ${stakeSaid(e.stake)}. ${e.left} more turn${e.left === 1 ? "" : "s"} to act before it is lost${e.fight ? " (the fight has its own clock while it lasts)" : ""}. `
    + `Tell it short and fast; it breaks into whatever they were doing, and the scene doesn't drift from it. Every choice is a response to it. When it is handled or lost, send emergencyOps over with how.`;
}
/** The alarm the player sees, and every member of their table. Pure. */
export const alarmSaid = (e, who = null) => (!e ? "" : `⚠ ${who ? `${who}: ` : ""}${e.what}${e.by ? `, by ${e.by}` : ""}. At stake: ${stakeSaid(e.stake)}. ${e.left} more turn${e.left === 1 ? "" : "s"} to act.`);
