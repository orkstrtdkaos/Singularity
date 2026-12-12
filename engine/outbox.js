// outbox.js — ⛔ CCODE-745: A WORD TO THE WORLD IS KEPT UNTIL IT HAS BEEN WRITTEN DOWN.
//
// Aevi's F50 (Halvard Ness, 2026-12-12): the player chose "Let it travel", the tab was one build behind, the write was refused, and the
// deed was gone — while the screen said "the world will hear." The event had been taken off the save BEFORE the write was tried, and the
// failure went to the console. ⚠️ ALL THREE DOORS DID THIS (a turn's deeds, a world-scale answer, a finished quest): each one fired the
// write and looked away, so a dead network, a timeout or a new release each cost whatever was being said at that moment.
//
// ⛑ SO A ROW IS WRITTEN HERE FIRST, AND LEAVES ONLY ONCE THE LEDGER HAS IT. It sits beside the save in this browser's storage, not on the
// character: nothing has to be pushed for it to be safe, and it cannot ride to another device and be sent from both.
// ⛑ SENDING TWICE IS HARMLESS, which is what makes retrying safe: `appendLedger` leaves out a row the month already holds. An answer lost
// on the way back ("it worked, but I never heard") is the case that needs it.

import { appendLedger, ledgerRowKey } from "./sync.js";

const KEY = id => `singularity.worldOutbox.${id}`;
/** More than a long session offline can produce. Past it the OLDEST goes, and it is said in the console. */
const MOST_WAITING = 200;
const _held = new Map();      // what storage would not take; kept for as long as the tab lives
const _sending = new Map();   // character id → the send in flight

/** What is still waiting to be told, oldest first. */
export function wordsWaiting(id) {
  let stored = [];
  try { const v = JSON.parse(localStorage.getItem(KEY(id)) || "[]"); if (Array.isArray(v)) stored = v; } catch { /* unreadable is empty */ }
  return [...stored, ...(_held.get(id) || [])];
}

function keep(id, rows) {
  if (rows.length > MOST_WAITING) console.warn(`[world] ${rows.length - MOST_WAITING} of the oldest waiting event(s) were let go`);
  const keepable = rows.slice(-MOST_WAITING);
  try {
    if (keepable.length) localStorage.setItem(KEY(id), JSON.stringify(keepable)); else localStorage.removeItem(KEY(id));
    _held.delete(id);
  } catch { _held.set(id, keepable); try { localStorage.removeItem(KEY(id)); } catch { /* the tab still has them */ } }
}

/** Put rows down. Call this BEFORE taking them off whatever held them. ⛔ Every row is given a moment here if it came without one: the
 *  moment is how a row is known again, and one that could not be recognised as sent would be sent for ever. */
export function keepWord(id, rows) {
  const have = wordsWaiting(id), seen = new Set(have.map(ledgerRowKey));
  const timed = rows.filter(Boolean).map(r => (r.at ? r : { ...r, at: new Date().toISOString() }));
  keep(id, [...have, ...timed.filter(r => !seen.has(ledgerRowKey(r)))]);
}

/** Try to send everything waiting. Never throws. `{ sent, waiting, reason }`: `waiting` is what is still here afterwards, and `reason` is
 *  why, in the write's own words. Calls made while one is in flight wait for it and then send whatever it did not carry. */
export async function sendWord(id) {
  while (_sending.has(id)) await _sending.get(id);
  const rows = wordsWaiting(id);
  if (!rows.length) return { sent: 0, waiting: 0, reason: null };
  const go = (async () => {
    try {
      await appendLedger(rows, id);
      const gone = new Set(rows.map(ledgerRowKey));
      keep(id, wordsWaiting(id).filter(r => !gone.has(ledgerRowKey(r))));   // what was said meanwhile stays
      return { sent: rows.length, waiting: wordsWaiting(id).length, reason: null };
    } catch (err) {
      console.warn("[world] not written yet, kept on this device:", err?.message);
      return { sent: 0, waiting: rows.length, reason: err?.message || "unreachable" };
    }
  })();
  _sending.set(id, go);
  try { return await go; } finally { _sending.delete(id); }
}
