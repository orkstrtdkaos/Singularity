// synctalk.js — ⛔ CCODE-745: WHAT A FAILED SEND SAYS TO A PLAYER (Aevi's P16, F44, F51).
//
// The character list told Erik's family "not going up: GH_STALE_BUILD_characters/player-8q2q06/…: this tab runs 2.28.5 and 2.28.6 is
// deployed — it must reload before it writes". ⚠️ SNG-552 put the cause on the screen for a good reason: a status line that hides the cause
// cost fifteen hours once. So the cause is still there, one tap down. What is said FIRST is what happened to their play and what to do.
//
// ⛑ PURE, and the one place a sync reason becomes a sentence, so two screens cannot word the same thing two ways.

import { isNewerBuild } from "./build.js";

const SAFE = "Your play is kept on this device";

/** CCODE-830 (the rest of Aevi's P16): why something didn't come through, as the end of a sentence about it (" because …"), or "" when there is nothing a player could do with the reason. ⛔ Never a code: that goes to the console. */
export function whyNot(err) {
  const r = String(err?.message || err || "");
  if (/NO_API_KEY/.test(r)) return " because there is no key in Settings";
  if (/GH_STALE_BUILD/.test(r)) return " because a new version of the game is out: reload the page first";
  if (/(?:API|GH_\w+)_40[13]\b|invalid x-api-key|authentication/i.test(r)) return " because the key in Settings was refused";
  if (/credit balance|billing/i.test(r)) return " because the key in Settings has no credit left";
  if (/rate.?limit|overloaded|_(?:429|529)\b/i.test(r)) return " because too much was asked at once: give it a minute";
  if (/failed to fetch|networkerror|load failed|network request failed|unreachable|_5\d\d\b/i.test(r)) return " because the connection dropped";
  if (/timeout|timed out|in time/i.test(r)) return " because no answer came in time";
  if (/quota/i.test(r)) return " because this device is out of room";
  return "";
}

/** `{ say, act, over }` — `act` is the one thing worth doing: "reload" · "retry" · null. `over` means the cause is no longer true (the tab
 *  was behind and has since been reloaded), so nothing needs saying as a warning. */
export function syncReasonWords(reason, running = null) {
  const r = String(reason || "");
  const stale = /GH_STALE_BUILD.*this tab runs \S+ and (\S+) is deployed/.exec(r);
  if (stale) {
    if (running && !isNewerBuild(stale[1], running)) return { say: "It was waiting for the new version, which you have now. It goes up as you play.", act: null, over: true };
    return { say: `A new version of the game is out (v${stale[1]}). ${SAFE}, and goes up when you reload the page.`, act: "reload", over: false };
  }
  if (r === "remote-newer") return { say: "Another device has a newer copy, so this one wasn't sent. Reload to bring that one in. This copy is kept as a spare.", act: "reload", over: false };
  if (r === "sync-off") return { say: "This device isn't connected to the shared world, so your play stays here.", act: null, over: false };
  if (/rate limit|GH_\w+_429/i.test(r)) return { say: `The shared world is busy. ${SAFE}, and it tries again in a few minutes.`, act: "retry", over: false };
  if (/GH_\w+_40[13]\b/.test(r)) return { say: `The shared world didn't accept this device. ${SAFE}. Reload the page, and sign in again if it asks.`, act: "reload", over: false };
  if (/GH_\w+_(409|422)\b/.test(r)) return { say: `Another save landed at the same moment. ${SAFE}, and it tries again as you play.`, act: "retry", over: false };
  if (!r || /GH_TIMEOUT|GH_\w+_5\d\d|fetch|network|load failed|unreachable/i.test(r)) return { say: `The shared world couldn't be reached. ${SAFE}, and it tries again as you play.`, act: "retry", over: false };
  return { say: `The shared world didn't take it. ${SAFE}, and it tries again as you play.`, act: "retry", over: false };
}
