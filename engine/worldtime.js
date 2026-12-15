// worldtime.js — time passage as a setting. Two modes:
//   "story" (default): the clock advances with play — hours per beat/travel/rest.
//   "real":  the game clock is anchored to the real-world clock at a configurable
//            ratio (game-hours per real-hour). The world moves while you're away.
// NOTE for v0.5 shared worlds: time mode must become a WORLD-level choice — one
// world, one clock. Until then it's a per-player setting applied to their campaign.

// CCODE-193 §2: module-private. Exported and imported by app.js, which never used it — the
// "live code, needless public surface" third of the importedNeverCalled list.
const TIME_MODES = ["story", "real"];
import { geodesic, worldPosBetween, walkingDays } from "./worldmap.js";
import { placedAncestor } from "./placeclimb.js";   // ✅ M5 (CCODE-710): the one climb — territory reads it too   // ✅ SNG-679 H5: a moving place walks its circuit on the great circle

export const DEFAULT_RATIO = 3; // real mode default: 1 real hour = 1 game day
 // registry:internal

// ⛔ CCODE-195 (Erik, from play): "It never ceases to be early-spring... even after over 1000 world ticks."
//
// He is right, and the arithmetic is brutal. A season was 45 character-days = 1080 character-hours, and a
// beat moves the clock 1–2 hours, so ONE SEASON COST ~600 TURNS and a full year ~4,800. His character stands
// at Day 15 — a third of the way into the first season — after weeks of play. The season was not slow, it
// was unreachable.
//
// ⚠️ AND WHAT IT HID WAS AUTHORED CONTENT, NOT A LABEL. `latentarcs.js` carries a SEASON_PRESSURE table:
// eight seasons, each with a condition line the GM narrates from and the arc-kinds it tilts toward — the dry,
// the scarcity, the breaking. SEVEN OF THE EIGHT HAVE NEVER BEEN REACHABLE BY ANY PLAYER. It reads as a stuck
// word in a header; what it actually did was hide seven-eighths of a written mechanic.
//
// ⛔ AND THE NUMBER WAS NOT TURNABLE. Both the length and the names were engine constants, so the people who
// own the world could not change its calendar without editing engine source. They are a dial now
// (`rules.worldClock.calendar`); these stay as the fallback for a pack that does not carry one.
const PORTIONS = ["early", "mid", "late"];

/** ⛔ ERIK 2026-09-16: "an entire 4 seasons should pass in about 4 months of real time... the world is 1/3 the size so there's fuzzy math
 *  there.... early-mid-late can break those seasons down into 12 day portions, as you say." — and, the same hour: "it should be described
 *  differently based on how close to the ring a PC is... the ring would have fewer seasons."
 *
 *  ⛑ ONE YEAR FOR THE WHOLE WORLD, and how many SEASONS a place divides it into depends on how far that place stands from the ring — the
 *  equator of the world sphere, where the traditions' homelands sit (|colatitude − 90|: 0 on the ring, 90 at the Crossing). Every season
 *  is early, mid and late. ⚑ MEASURED where people are: the valley sits ~70° from the ring (Millbrook 69.7, the Kindly Rest 68.7), sixty
 *  places sit within 10° of it. The authored calendar (`rules.worldClock.calendar`) is in force; this is the fallback for a pack that
 *  carries none, and it IS that calendar, so the two cannot tell different stories. */
const DEFAULT_CALENDAR = {
  yearDays: 144, portions: PORTIONS, defaultBand: "far",
  bands: [
    { id: "far", fromRingDegrees: 45, seasons: ["spring", "summer", "autumn", "winter"] },
    { id: "middle", fromRingDegrees: 15, seasons: ["spring", "summer", "winter"] },
    { id: "ring", fromRingDegrees: 0, seasons: ["rains", "dry"] },
  ],
};
let _calendar = DEFAULT_CALENDAR;

/** A band's season names, in the order the year passes through them: "early-spring", "mid-spring", "late-spring", … An older flat
 *  calendar's `names` are used as authored. */
export function seasonNames(band, cal = _calendar) {
  if (Array.isArray(band?.names) && band.names.length) return band.names;
  const portions = Array.isArray(cal?.portions) && cal.portions.length ? cal.portions : PORTIONS;
  return (band?.seasons || []).flatMap(s => portions.map(p => `${p}-${s}`));
}
const bandById = (id, cal = _calendar) => (cal?.bands || []).find(b => b.id === id) || null;

/** The season calendar in force — with the flat view of its default band (`seasons`, `daysPerSeason`) DERIVED for the readers that ask
 *  for one, never stored beside it. */
export function seasonCalendar() {
  const band = bandById(_calendar.defaultBand) || _calendar.bands[0];
  const seasons = seasonNames(band);
  return { ..._calendar, seasons, daysPerSeason: _calendar.yearDays / seasons.length };
}

/** CCODE-195: install the authored calendar. Called once from `loadContent`. A malformed block is REFUSED rather than half-applied — no
 *  bands, a band with no seasons, or a year a band cannot divide into whole days is a header that reads `undefined` or a portion of a
 *  fraction of a day nobody chose. The older flat shape (`seasons` × `daysPerSeason`) is still read, as one band. Returns what is in force. */
export function setSeasonCalendar(cal) {
  const portions = Array.isArray(cal?.portions) && cal.portions.length && cal.portions.every(p => typeof p === "string" && p.trim()) ? cal.portions : PORTIONS;
  const yearDays = Number(cal?.yearDays);
  const bands = (Array.isArray(cal?.bands) ? cal.bands : []).filter(b => b && typeof b.id === "string" && Number.isFinite(Number(b.fromRingDegrees))
    && Array.isArray(b.seasons) && b.seasons.length && b.seasons.every(s => typeof s === "string" && s.trim()));
  if (bands.length && bands.length === (cal.bands || []).length && Number.isFinite(yearDays) && yearDays > 0
    && bands.every(b => Number.isInteger(yearDays / seasonNames(b, { portions }).length))) {
    _calendar = { yearDays, portions, defaultBand: bands.some(b => b.id === cal.defaultBand) ? cal.defaultBand : bands[0].id, bands };
    return seasonCalendar();
  }
  const seasons = Array.isArray(cal?.seasons) ? cal.seasons.filter(s => typeof s === "string" && s.trim()) : [];
  const days = Number(cal?.daysPerSeason);
  if (!Array.isArray(cal?.bands) && seasons.length && Number.isFinite(days) && days > 0) {
    _calendar = { yearDays: seasons.length * days, portions, defaultBand: "all", bands: [{ id: "all", fromRingDegrees: 0, names: seasons }] };
  }
  return seasonCalendar();
}

/** How far a place stands from the ring, in degrees: 0 on it, 90 at the Crossing. Null for a place with no position. */
export function degreesFromRing(place) {
  const c = Number(place?.worldPos?.colatitude ?? place?.colatitude);
  return Number.isFinite(c) ? Math.abs(c - 90) : null;
}

/** Which band of the calendar a place lives in. ⚠️ A place with no position lives in the calendar's DECLARED default band — the authored
 *  `defaultBand`, never a guess made here. */
export function seasonBandFor(place, cal = _calendar) {
  const d = degreesFromRing(place);
  const fallback = bandById(cal.defaultBand, cal) || cal.bands[0];
  if (d == null) return fallback;
  return (cal.bands || []).filter(b => d >= Number(b.fromRingDegrees))
    .sort((a, b) => Number(b.fromRingDegrees) - Number(a.fromRingDegrees))[0] || fallback;
}

/** The nearest place with a position — a spot inside a town has the town's sky. Climbs `parentId`; null when none has one. */
export function positionedPlace(locations, id, { worldDay = null } = {}) {
  const loc = placedAncestor(locations, id);
  if (!loc) return null;
  // ✅ SNG-679 H5: *"`positionedPlace` answers the live position for these three, so maps, routing and `whereOf` agree."* ⛑ Only when
  // the caller says WHICH day — a caller with no day gets the authored point, as it always has, so nothing reads the wall clock here.
  // ⛑ CCODE-692: a record `liveLocations` already put where it is today (`circuitAt`) is not walked a second time — its circuit's
  // first point would be its live point, and the place would be moved twice
  if (worldDay != null && loc.carriage?.circuit && !loc.circuitAt) {
    const live = circuitPosition(loc, worldDay, { locations });
    if (live?.worldPos) return { ...loc, worldPos: { ...loc.worldPos, ...live.worldPos }, circuitAt: live };
  }
  if (worldDay != null && loc.closes && !loc.closesAt) {   // CCODE-837
    const live = closingPosition(loc, worldDay, { locations });
    if (live) return { ...loc, worldPos: { ...loc.worldPos, ...live.worldPos }, closesAt: live };
  }
  return loc;
}

/* ═════ SNG-679 H5 · MOVING PLACES MOVE ═════
 * ✅ AEVI: *"`circuitPosition(loc, worldDay)` walks `carriage.circuit` at `daysPerCircuit`. Each leg gets days in proportion to its
 * great-circle length, and the position comes from the same H2 rule. … The Unlanded never stops, so it has no "at" state. The Long
 * Span and the Wend are "at" a waypoint for the first part of each leg. Their content says nothing finer, so use a stop of 20% of
 * the leg's days."*
 * ⛔ THE CIRCUIT'S FIRST ENTRY IS THE PLACE ITSELF, at its authored point; the rest are the places it passes. It closes: the last leg
 * runs back to the first. ⛑ PURE AND DETERMINISTIC in the world's day, so every game puts the Long Span in the same field today. */
export const CIRCUIT_STOP = 0.2;
/* ✅ AEVI 2026-10-08: *"`carriage.halts: false` is on the Unlanded. You can drop `NEVER_HALTS`."* The field is the only source now:
 * the Unlanded's own words, *"It does not halt … the circuit is where it PASSES, not where it stays"*, are in its record. */
export function circuitPosition(loc, worldDay, { locations = {} } = {}) {
  const c = loc?.carriage;
  const ids = Array.isArray(c?.circuit) ? c.circuit : null;
  const total = Number(c?.daysPerCircuit);
  if (!ids || ids.length < 2 || !(total > 0) || worldDay == null || !Number.isFinite(Number(worldDay))) return null;
  const pts = ids.map((pid) => (pid === loc.id ? loc : locations?.[pid]) || null);
  if (pts.some((p) => !p?.worldPos || !Number.isFinite(Number(p.worldPos.colatitude)))) return null;
  const n = pts.length;
  const lens = pts.map((p, i) => { const d = geodesic(p, pts[(i + 1) % n]); return Number.isFinite(d) && d > 0 ? d : 0.01; });
  const sum = lens.reduce((a, b) => a + b, 0);
  const halts = c.halts !== false;
  let t = ((Number(worldDay) % total) + total) % total;
  for (let i = 0; i < n; i++) {
    const legDays = (total * lens[i]) / sum;
    if (t <= legDays || i === n - 1) {
      const from = ids[i], to = ids[(i + 1) % n];
      const stop = halts ? CIRCUIT_STOP * legDays : 0;
      if (t < stop) return { worldPos: { colatitude: Number(pts[i].worldPos.colatitude), longitude: Number(pts[i].worldPos.longitude) }, at: from, from, to, fraction: 0, leg: i, legDays, dayInCircuit: Number(worldDay) % total };
      const f = Math.max(0, Math.min(1, (t - stop) / Math.max(1e-6, legDays - stop)));
      const wp = worldPosBetween(pts[i], pts[(i + 1) % n], f);
      return { worldPos: wp ? { colatitude: Number(wp.colatitude), longitude: Number(wp.longitude) } : { ...pts[i].worldPos }, at: null, from, to, fraction: f, leg: i, legDays, dayInCircuit: Number(worldDay) % total };
    }
    t -= legDays;
  }
  return null;
}
/** ⛔ CCODE-837 (Aevi's P80: "the drift's edge" was a place in a quest and nowhere on the map) — A PLACE THAT COMES CLOSER. `closes` is { from, toward, daysOff, onDay, perDay, nearest }:
 *  it stands on the line between two places, `daysOff` days' walk short of the one it moves toward on world day `onDay`, `perDay` days' walk nearer each day after, and never nearer than `nearest`.
 *  Before that day it was further off, up to the place it comes from. Pure, and the same for every game on the same day. */
const A_SHORT_WALK = 0.1;   // of a day
export function closingPosition(loc, worldDay, { locations = {} } = {}) {
  const c = loc?.closes, a = locations?.[c?.toward], b = locations?.[c?.from], day = Number(worldDay);
  if (!a?.worldPos || !b?.worldPos || worldDay == null || !Number.isFinite(day)) return null;
  const whole = walkingDays(a, b); if (!(whole > 0)) return null;
  // ⛔ CCODE-842 (Aevi's F241): THE RECORD WINS. Where this character's own story has stood on it, that is where it is for them, a short walk out, on any day
  const stood = loc.stoodAt ? positionedPlace(locations, loc.stoodAt) : null;
  if (stood?.worldPos) { const far = walkingDays(stood, b), out = far > 0 ? worldPosBetween(stood, b, Math.min(0.5, A_SHORT_WALK / far)) : null; if (out) return { worldPos: { colatitude: Number(out.colatitude), longitude: Number(out.longitude) }, daysOff: A_SHORT_WALK, toward: loc.stoodAt, from: c.from, stood: true }; }
  const off = Math.min(whole, Math.max(Number(c.nearest) || 0, (Number(c.daysOff) || 0) - (day - (Number(c.onDay) || 0)) * (Number(c.perDay) || 0)));
  const at = worldPosBetween(a, b, off / whole);
  return at ? { worldPos: { colatitude: Number(at.colatitude), longitude: Number(at.longitude) }, daysOff: Math.round(off * 100) / 100, toward: c.toward, from: c.from } : null;
}
/** Where a moving place is today, in words a card can show — or null for a place that does not move. */
export function circuitWords(loc, worldDay, { locations = {} } = {}) {
  const near = closingPosition(loc, worldDay, { locations });
  if (near?.stood) return `It is a short walk from ${locations?.[near.toward]?.name || near.toward}, where you found it.`;
  if (near) return `It comes nearer to ${locations?.[near.toward]?.name || near.toward} as the days go by: about ${near.daysOff === 1 ? "a day" : `${near.daysOff} days`}’ walk off today.`;
  const live = circuitPosition(loc, worldDay, { locations });
  if (!live) return null;
  const nm = (id) => (id === loc.id ? "its own ground" : locations?.[id]?.name || id);
  if (live.at) return `Today it is at ${nm(live.at)}, and moves on toward ${nm(live.to)}.`;
  return `Today it is on the way from ${nm(live.from)} to ${nm(live.to)}, ${Math.round(live.fraction * 100)}% of the way.`;
}

export const ADVANCE = { beat: 1, travel: 3, rest: 8, sceneEnd: 2 };

export function newClock(startDay = 1, startHour = 8) {
  return { schemaVersion: 1, day: startDay, hour: startHour, realAnchor: null };
}

export function getTimeSettings() {
  const mode = localStorage.getItem("singularity.timeMode");
  const ratio = parseFloat(localStorage.getItem("singularity.timeRatio"));
  return { mode: TIME_MODES.includes(mode) ? mode : "story", ratio: ratio > 0 ? ratio : DEFAULT_RATIO };
}
export function setTimeSettings({ mode, ratio }) {
  if (TIME_MODES.includes(mode)) localStorage.setItem("singularity.timeMode", mode);
  if (ratio > 0) localStorage.setItem("singularity.timeRatio", String(ratio));
}

/** Current clock reading, honoring the mode. Real mode derives from the anchor;
 *  story mode returns stored values. Re-anchors lazily on mode entry. */
export function readClock(clock, settings = getTimeSettings(), place = null) {
  if (settings.mode === "real") {
    if (!clock.realAnchor) {
      clock.realAnchor = { atMs: Date.now(), day: clock.day, hour: clock.hour };
    }
    const elapsedRealHours = (Date.now() - clock.realAnchor.atMs) / 3600000;
    const gameHours = elapsedRealHours * settings.ratio;
    const total = clock.realAnchor.day * 24 + clock.realAnchor.hour + gameHours;
    return fromTotalHours(total, place);
  }
  clock.realAnchor = null; // story mode: drop the anchor so re-entering real mode re-anchors from here
  return fromTotalHours(clock.day * 24 + clock.hour, place);
}

/** Advance the clock by N game-hours (story mode only; real mode advances itself).
 *  In real mode this persists the derived time so switching back to story is seamless. */
export function advanceClock(clock, hours, settings = getTimeSettings()) {
  const cur = readClock(clock, settings);
  if (settings.mode === "real") { clock.day = cur.day; clock.hour = cur.hour; return cur; }
  // CCODE-757 (F71) — ⛔ LESS THAN AN HOUR IS STILL TIME. The hour is kept whole, so every beat the telling called a quarter or a half of an
  // hour added nothing at all: Vell's second day was 23 beats long and moved from six to nine in the morning, and the night's sleep at the end of
  // it woke at one o'clock, "deep night", while the telling had the shutters coming down. ⛑ What is left over is carried to the next beat.
  const total = cur.day * 24 + cur.hour + (Number(clock.part) || 0) + hours;
  const next = fromTotalHours(total);
  clock.day = next.day; clock.hour = next.hour;
  const part = Math.round((total - Math.floor(total)) * 100) / 100;
  if (part > 0 && part < 1) clock.part = part; else delete clock.part;
  return next;
}

/** PURE. How long a night's sleep takes from this hour. A night ends in the light: one that would end in the dark goes on to dawn, because the
 *  telling wakes them in the morning and the clock has to be in the same place. */
export const FIRST_LIGHT = 6;
export function nightHours(clock, hours = ADVANCE.rest) {
  const wake = ((Number(clock?.hour) || 0) + hours) % 24;
  return wake < FIRST_LIGHT ? hours + FIRST_LIGHT - wake : wake >= 21 ? hours + 24 - wake + FIRST_LIGHT : hours;
}

/** ⛔ CCODE-836 (Aevi's F233) — A NIGHT TOLD TO THE LIGHT ENDS IN THE LIGHT, whoever told it. "Rest the night in the shed", told to "First light is here", came with eight hours from seven in the evening: three in the morning. The next telling went by the clock and
 *  took the dawn back. Sleep has ended in the light since CCODE-757; a night in the story does now too. ⛑ Only where the hours are a night's, they end in the dark, and the words have it light: the telling itself, or an act that slept until then with nothing in the
 *  telling that says it is still dark. `act`: what they chose. Returns the hours. Pure. */
const LIGHT = "(?:first light|dawn|daybreak|day break|sun ?rise|sun ?up|gr[ea]y light|morning)", REST = /\b(?:sleep|sleeps|slept|asleep|rest|rests|rested|resting|night|bed|bedded|doze|dozes|camp|camps|vigil|watch)\b/;
const IS_LIGHT = new RegExp(`\\b${LIGHT} (?:is here|is coming|is (?:grey|gray|thin|pale|breaking)|has (?:come|broken)|comes|came|coming (?:in|under|through)|finds you|breaks|broke|arrives|wakes you)\\b|\\b(?:wakes?|woke|waking) (?:you )?(?:up )?(?:to|with|at|in) (?:the )?(?:\\w+ ){0,2}${LIGHT}\\b`);
const STILL_DARK = /\b(?:still (?:dark|night)|not (?:yet|quite) (?:first )?(?:light|dawn|morning|day)|middle of the night|(?:dead|small hours) of (?:the )?night|small hours|deep night|(?:long|well|hours?) before (?:first light|dawn|daybreak|morning))\b/;
const NOT_YET = /\b(?:when|until|till|til|before|if|once|by the time|as soon as|after|the next time|promise of|hope of|waiting for) (?:the |a )?(?:\w+ )?$/;
const lastAt = (re, text, ok = () => true) => { let at = -1; for (const m of text.matchAll(new RegExp(re.source, "g"))) if (ok(text.slice(0, m.index))) at = m.index; return at; };
export function toldHours(clock, hours, { act = "", why = "", narration = "" } = {}) {
  if (!(hours >= 4 && hours <= 14)) return hours;
  const told = plainWords(narration), asked = plainWords(`${act} ${why}`), light = lastAt(IS_LIGHT, told, before => !NOT_YET.test(before)), dark = lastAt(STILL_DARK, told);
  return light > dark || (dark < 0 && REST.test(asked) && new RegExp(`\\b${LIGHT}\\b`).test(asked)) ? nightHours(clock, hours) : hours;   // whichever the telling says last is how it leaves them
}
const plainWords = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");

function fromTotalHours(total, place = null) {
  const day = Math.floor(total / 24);
  const hour = Math.floor(total % 24);
  // ⛔ THE SEASON IS THE WORLD'S (see `worldSeason`): the same for every traveller in one band at one moment, turning with the world clock —
  // and WHICH seasons a year holds depends on how far the place stands from the ring.
  const season = worldSeason(Date.now(), getWorldEpoch(), place);
  return { day, hour, phase: phaseOf(hour), season, label: `Day ${day}, ${phaseOf(hour)} (${season})` };
}

/** ⛔ ERIK 2026-09-16: "perhaps fix the world clock and the lack of season progression? I've tried to have this fixed before but my
 *  characters are all still sitting at Early-Spring... i'm hoping the seasons are actually tied to the world clock and not the
 *  characters days."
 *
 *  ⚑ MEASURED: after weeks of play the character clocks read Day 2 (Adelheid), Day 4 (Loki, Splarf, Brynjar), Day 18 (Silas) — a
 *  beat moves one an hour or two — so every season past the first two was still out of reach. CCODE-195 shortened the season to 12
 *  days and could not fix it, because the thing that did not move was the CHARACTER'S day. The world clock reads world-day 78 on every
 *  device, one world day for each real day.
 *
 *  ⛑ SO THE SEASON IS READ FROM THE WORLD DAY: one season for everyone at one moment, turning with real time — 12 real days a season
 *  on the authored calendar. ⚠️ This reverses CCODE-195's reading of `world_clock.json` ("a season is something a traveller lives
 *  through") on Erik's word. The character's own "Day N" is still theirs: the days they have been on the road. */
export function seasonOfWorldDay(worldDay, place = null) {
  const names = seasonNames(seasonBandFor(place));
  const day = Math.max(1, Math.floor(Number(worldDay) || 1));
  const yearDay = (day - 1) % _calendar.yearDays;
  return names[Math.floor(yearDay / (_calendar.yearDays / names.length))];
}
export function worldSeason(nowMs = Date.now(), epoch = getWorldEpoch(), place = null) { return seasonOfWorldDay(absoluteWorldDay(nowMs, epoch), place); }

export function phaseOf(hour) {
  if (hour < 5) return "deep night";
  if (hour < FIRST_LIGHT) return "before dawn";   // CCODE-839 (Aevi's F236): the header said "dawn" over a telling that was still dark
  if (hour < 8) return "dawn";
  if (hour < 12) return "morning";
  if (hour < 14) return "midday";
  if (hour < 18) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}

// ---------- SNG-041: one world, one clock (the shared absolute) ----------
// Every character's LOCAL frame is their per-character `clock` above (play-paced — it waits
// for the player, advancing by beats/travel/rest / narrative time). The FAR WORLD runs on a
// single SHARED epoch — a fixed origin identical on every device — so cross-character events
// reconcile on ONE calendar and the far world ages in real time whether or not anyone plays.
// The root bug this fixes: newClock(startDay=1) gave each character its own Day-1, so "Day 8"
// and "Day 11" were two private counts with no shared reference.

// The shared world origin. A FIXED constant (never Date.now() — a per-device init would give
// each device a different epoch and break "one clock"). worldDay 1 begins here; the far world
// advances at `rate` world-days per real-day. Tunable via setWorldEpoch / the synced region
// config, but the constant guarantees every device agrees with zero sync dependency.
const WORLD_EPOCH_MS = Date.UTC(2026, 6, 1);   // 2026-07-01T00:00:00Z = world-day 1
const WORLD_EPOCH_DAY = 1;
const WORLD_DAYS_PER_REAL_DAY = 1;             // real pace: the far world ages one day per real day
const MS_PER_DAY = 86400000;

/** The shared world epoch (fixed constant by default; a synced/local override may tune it). */
export function getWorldEpoch() {
  try {
    const raw = JSON.parse(localStorage.getItem("singularity.worldEpoch") || "null");
    if (raw && Number.isFinite(raw.atMs) && Number.isFinite(raw.worldDay)) {
      return { atMs: raw.atMs, worldDay: raw.worldDay, rate: raw.rate > 0 ? raw.rate : WORLD_DAYS_PER_REAL_DAY };
    }
  } catch { /* fall through to the constant */ }
  return { atMs: WORLD_EPOCH_MS, worldDay: WORLD_EPOCH_DAY, rate: WORLD_DAYS_PER_REAL_DAY };
}
export function setWorldEpoch(epoch) {
  if (epoch && Number.isFinite(epoch.atMs) && Number.isFinite(epoch.worldDay)) {
    localStorage.setItem("singularity.worldEpoch", JSON.stringify({ atMs: epoch.atMs, worldDay: epoch.worldDay, rate: epoch.rate > 0 ? epoch.rate : WORLD_DAYS_PER_REAL_DAY }));
  }
}

/** THE reconciliation key: the absolute world-day right now (or at nowMs). Identical on every
 *  device, real-time. Two characters at different journey-days read the SAME value at once. */
export function absoluteWorldDay(nowMs = Date.now(), epoch = getWorldEpoch()) {
  const elapsedDays = Math.max(0, (nowMs - epoch.atMs) / MS_PER_DAY) * epoch.rate;
  return epoch.worldDay + Math.floor(elapsedDays);
}

const MS_PER_HOUR = MS_PER_DAY / 24;
/** SNG-191: WORLD TIME as a monotonic COUNT — real-time-derived, ~1 per hour, never rewound. It is the
 *  shared ORDERING key, and it is deliberately NOT in the same unit as character days: two clocks in
 *  the same unit invite arithmetic (and a day-number to invent), two clocks in different units simply
 *  coexist. Same epoch → same count on every device. This is the logical clock the whole system agrees
 *  a "before/after" on, and it is what removes the world day-number the GM kept fabricating. */
export function worldCount(nowMs = Date.now(), epoch = getWorldEpoch()) {
  const elapsedHours = Math.max(0, (nowMs - epoch.atMs) / MS_PER_HOUR) * (epoch.rate || 1);
  const base = Number.isFinite(epoch.worldDay) ? epoch.worldDay * 24 : 24;   // the count where the day-epoch stood, ×24
  return base + Math.floor(elapsedHours);
}

/** SNG-191 §2: render the count in the LOCAL people's idiom — one count underneath, many words on top.
 *  Cairnhold's ashwardens say "tolls", the enginewrights "revolutions", the rootkin "risings". A people
 *  whose idiom is the parenthetical refusal (the churnfolk, who cheerfully keep no steady one) falls
 *  back to the canonical formal term. `worldClock` is CONTENT.worldClock; `peopleId` is the traditionId
 *  of the region the character stands in. Pure. */
export function worldCountLabel(count, worldClock = null, peopleId = null) {
  const formal = worldClock?.unit?.formal || "the Kept Count";
  const raw = peopleId && worldClock?.idioms?.[peopleId]?.word;
  const idiom = raw && !String(raw).startsWith("(") ? String(raw) : null;
  return idiom ? `${count} ${idiom}` : `${formal} stands at ${count}`;
}

/** Full absolute world-date reading — what the world clock shows.
 *
 * ⛔ CCODE-195: NO SEASON HERE. This computed one from WORLD days and put it in the feed label, while the
 * header computed a different one from CHARACTER days — so one game could show two seasons for one moment,
 * and did. `world_clock.json` settles which is real: *"Character time is days and seasons — personal,
 * human. World time is a monotonic COUNT."* A season is something a traveller lives through, not a property
 * of the shared count, so the world date states the day it can derive and stops there. */
export function worldDate(nowMs = Date.now(), epoch = getWorldEpoch()) {
  const worldDay = absoluteWorldDay(nowMs, epoch);
  return { worldDay, label: `World-day ${worldDay}` };
}

/** Absolute world-day for a real-time stamp (ISO string or ms) — e.g. a ledger event's `.at`,
 *  so a cross-character event dates the SAME on every viewer's calendar. Unknown → null
 *  (derives-never-fabricates: no invented absolute dates). */
/** ⛔ CCODE-878 (Erik, 2026-12-15: "once people are minted... they should grow like anyone else... so a calendar growth makes sense and the
 *  floor should be the world clock, but if they accelerate through player story that is fine.")
 *  WHAT A CHARACTER'S OWN DAYS WERE ON THE WORLD'S CALENDAR, from the moments of PLAY a save already carries: every deed and every
 *  companion's bond is written with both the character's clock day and the world day. ⚠️ NOT the sessions: their `startDay` is a WORLD
 *  day (chronicle.js), so they pair nothing. ⚠️ NOT today: the world runs on between sessions while the clock stands still, so today is
 *  no moment of play (`clockNowPair` gives it separately). Sorted by clock day. Pure. */
export function clockWorldPairs(character) {
  const out = [];
  const add = (d, w) => { if (d == null || w == null) return; const a = Number(d), b = Number(w); if (Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0) out.push([a, b]); };
  for (const x of Array.isArray(character?.deeds) ? character.deeds : []) add(x?.day, x?.worldDay);
  for (const x of Array.isArray(character?.bondLog) ? character.bondLog : []) add(x?.day, x?.worldDay);
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
/** Today as [the character's clock day, the world day]. The clock as the app reads it; where that can't run (no browser settings, as
 *  in node), the day the clock has stored. Null with no clock. */
export function clockNowPair(character, { nowMs = Date.now() } = {}) {
  if (!character?.clock) return null;
  let d = null; try { d = readClock(character.clock).day; } catch { d = null; }
  if (d == null || !Number.isFinite(Number(d))) d = character.clock.day ?? null;   // a clock stored without its hour reads as no day at all
  return d == null || !Number.isFinite(Number(d)) ? null : [Number(d), absoluteWorldDay(nowMs)];
}
/** The world day a meeting on clock day `d` is dated to, crediting as little time as the record allows: the LAST moment of play the
 *  save shows on that same clock day, never later than the first moment of a later one and never earlier than the last of an earlier one.
 *  With nothing on that day, the first moment after it, and today is one (a meeting on the day the clock still stands at happened by
 *  now); with nothing after, the last before; with nothing at all, today. Pure. */
export function worldDayOfClockDay(pairs, d, { now = null } = {}) {
  let same = null, after = null, before = null;
  for (const [cd, wd] of Array.isArray(pairs) ? pairs : []) {
    if (cd === d) same = same == null ? wd : Math.max(same, wd);
    else if (cd > d) after = after == null ? wd : Math.min(after, wd);
    else before = before == null ? wd : Math.max(before, wd);
  }
  if (now && now[0] >= d) after = after == null ? now[1] : Math.min(after, now[1]);
  let out = same != null ? (after != null ? Math.min(same, after) : same) : after ?? before ?? (now ? now[1] : null);
  if (out != null && before != null) out = Math.max(out, before);
  return out;
}

export function worldDayAt(atMsOrIso, epoch = getWorldEpoch()) {
  const ms = typeof atMsOrIso === "number" ? atMsOrIso : Date.parse(atMsOrIso);
  if (!Number.isFinite(ms)) return null;
  return absoluteWorldDay(ms, epoch);
}

/** "N days ago"-style phrasing relative to the viewer's current absolute world-day, so an
 *  Ent-timeline event and this character's scene share one felt calendar. */
export function relativeWorldDays(eventWorldDay, nowWorldDay = absoluteWorldDay()) {
  if (!Number.isFinite(eventWorldDay)) return "at an unknown time";
  const d = nowWorldDay - eventWorldDay;
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.round(d / 7)} weeks ago`;
  return `${Math.round(d / 30)} months ago`;
}
