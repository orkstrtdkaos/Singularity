// sync.js — GitHub transport for the SHARED world. Swappable by design: nothing
// outside this file knows the world lives on GitHub. v0.1 ships character +
// profile backup and ledger append; shared scenes arrive in v0.5 on the same
// primitives.
//
// Concurrency law (learned the hard way in Tether): a client only ever writes
// (a) files it exclusively owns — its character, its profile — and
// (b) APPEND-ONLY ledger files, retried on SHA conflict with a fresh read.
// Region state is written by the world-tick only. Nobody edits shared files in place.

// ⛔ CCODE-394: ONE OF THE TWO IMPORTS THIS FILE HAS (CCODE-1152 added `settings.js`, a leaf too), and it is here rather than injected on purpose — a guard the app has to remember to
// install is a guard that will one day not be installed (the four doors, every time). `build.js` is a leaf: a version constant and a
// fetch that answers "not stale" whenever it cannot ask.
import { staleBuild } from "./build.js";
import { takeLaterSettings } from "./settings.js";

const API = "https://api.github.com";
const GH_TIMEOUT_MS = 12000; // SNG-115: per-request deadline — a stalled GitHub write must never hang the caller forever
const GH_UPLOAD_MS_PER_MB = 20000; // SNG-552: …plus this much per MB of request body — see deadlineFor

/** Race a promise against a deadline; on timeout, reject with `label` (and run onTimeout, e.g. an abort).
 *  Pure + testable: a never-resolving promise rejects within `ms`. Every ghGet/ghPut goes through this,
 *  so every sync caller (feedback, character save, ledger) inherits a bounded wait — no per-caller fix. */
export function raceTimeout(promise, ms, label = "TIMEOUT", onTimeout = null) {
  let timer;
  const deadline = new Promise((_, reject) => { timer = setTimeout(() => { try { onTimeout?.(); } catch { /* abort best-effort */ } reject(new Error(label)); }, ms); });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

/** ⛔ SNG-552 — A FIXED DEADLINE ON A PAYLOAD THAT GROWS FOREVER IS A DEADLINE THAT WILL FAIL.
 *  12s was set in SNG-115 when a save was 23KB. Silas's is 1.38MB — 1.84MB once base64'd — and the whole of
 *  SNG-550 says it only goes up. ⚠️ At 12s that upload needs a sustained 1.2Mbps just to finish, which is not
 *  a thing a phone on mobile data can promise, and the failure would land as GH_TIMEOUT on the very write this
 *  commit exists to make succeed. So the deadline now buys time per megabyte sent, and only for what is sent:
 *  a GET still gets the original 12s, because a read that stalls must still fail fast. */
function deadlineFor(opts) {
  const bytes = typeof opts?.body === "string" ? opts.body.length : 0;
  return GH_TIMEOUT_MS + Math.ceil(bytes / 1e6) * GH_UPLOAD_MS_PER_MB;
}

/** fetch with an AbortController deadline: on timeout the request is CANCELLED and the await rejects
 *  (GH_TIMEOUT) so the caller's catch runs — routing feedback to its "never lose it" queue. */
function ghFetch(url, opts) {
  const auth = opts?.headers?.authorization;
  if (auth === `Bearer ${FAMILY_PAT}`) {
    const headers = { ...opts.headers }; delete headers.authorization;
    // the API goes through the Worker; a raw download_url is a public file and needs no token at all
    if (String(url).startsWith(API + "/")) url = "/api/gh/" + String(url).slice(API.length + 1);
    opts = { ...opts, headers };
  }
  const ctrl = new AbortController();
  const call = fetch(url, { ...opts, signal: ctrl.signal }).catch(e => { throw (e?.name === "AbortError" ? new Error("GH_TIMEOUT") : e); });
  return raceTimeout(call, deadlineFor(opts), "GH_TIMEOUT", () => ctrl.abort());
}

// FAMILY SYNC (2026-12-11): on singularity.orkstrtdkaos.com a signed-in family member's saves go up through the site's
// Worker, which holds the repo token as a Cloudflare secret — nobody pastes a GitHub token into a browser. The config hands
// back a sentinel as the pat, and ghFetch (the one seam every GitHub call passes through) sends sentinel-signed requests to
// /api/gh instead of api.github.com. ⚠️ A token the player typed always wins; on any other host nothing changes.
export const FAMILY_PAT = "__family__";
let _familySync = false;
export function setFamilySync(on) { _familySync = !!on; }
export function getOwnSyncPat() { try { return localStorage.getItem("singularity.gh.pat") || ""; } catch { return ""; } }
export function getSyncConfig() {
  return {
    owner: localStorage.getItem("singularity.gh.owner") || "orkstrtdkaos",
    repo: localStorage.getItem("singularity.gh.repo") || "Singularity",
    pat: getOwnSyncPat() || (_familySync ? FAMILY_PAT : "")
  };
}
export function setSyncConfig({ owner, repo, pat }) {
  if (owner !== undefined) localStorage.setItem("singularity.gh.owner", owner.trim());
  if (repo !== undefined) localStorage.setItem("singularity.gh.repo", repo.trim());
  if (pat !== undefined) localStorage.setItem("singularity.gh.pat", pat.trim());
}
export function syncEnabled() {
  const c = getSyncConfig();
  return !!(c.owner && c.repo && c.pat);
}

async function ghGet(path, { fresh = false } = {}) {
  const { owner, repo, pat } = getSyncConfig();
  const res = await ghFetch(`${API}/repos/${owner}/${repo}/contents/${path}`, {
    headers: { authorization: `Bearer ${pat}`, accept: "application/vnd.github+json" },
    // ⛔ CCODE-386: a read a MERGE rests on revalidates — the API marks answers cacheable for 60s, and a merge on a cached body is a clobber
    ...(fresh ? { cache: "no-cache" } : {})
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GH_GET_${res.status}`);
  return res.json();
}

/** ⛔ SNG-549 — THE READ THAT WENT BLIND AT ONE MEGABYTE, AND TOOK BOTH SYNC GUARANTEES WITH IT.
 *
 *  The contents API stops returning inline `content` above 1,000,000 bytes: it answers 200 with an EMPTY content field and
 *  `encoding: "none"`. Silas's save crossed that line and stands at 1,403,541 bytes. So `atob("")` gave "", `JSON.parse("")`
 *  threw, the catch returned NULL — and every caller reads null as "there is no remote".
 *
 *  ⚠️ TWO GUARANTEES DIED ON THE SAME LINE, in silence, and Erik hit both inside one minute:
 *   · THE PULL kept the stale local copy ("nothing to adopt"), so his phone loaded a four-day-old Silas at level 31.
 *   · THE PUSH GUARD waved that copy through ("nothing to clobber"), and it overwrote a save 267 revs ahead of it — level 33
 *     down to 31, 61 established facts down to 48, 51 deeds down to 37.
 *  ⛔ A GUARD THAT PASSES WHEN IT CANNOT SEE IS NOT A GUARD, and this one had been blind since the file crossed the line.
 *
 *  ⛑ THE RAW MEDIA TYPE HAS NO SUCH LIMIT (100MB), so the read asks for the body itself instead of a base64 envelope, with
 *  `download_url` as the fallback for a host that ignores the accept header. ⚠️ AND IT THROWS RATHER THAN RETURNING NULL:
 *  "I could not read it" and "it is not there" must never again be the same answer. */
async function ghGetRaw(path, { fresh = false } = {}) {
  const { owner, repo, pat } = getSyncConfig();
  const url = `${API}/repos/${owner}/${repo}/contents/${path}`;
  const res = await ghFetch(url, { headers: { authorization: `Bearer ${pat}`, accept: "application/vnd.github.raw" }, ...(fresh ? { cache: "no-cache" } : {}) });
  if (res.status === 404) return null;                       // genuinely absent — the ONE null this is allowed to return
  if (!res.ok) throw new Error(`GH_GET_${res.status}`);
  const text = await res.text();
  if (text && text.trim()) return text;
  // the host answered in the metadata shape anyway: take the body from `download_url`, which is never truncated
  const meta = await ghGet(path, { fresh });
  if (!meta) return null;
  if (meta.content && meta.content.trim()) return decodeURIComponent(escape(atob(meta.content.replace(/\n/g, ""))));
  if (!meta.download_url) throw new Error("GH_GET_NO_BODY");
  const dl = await ghFetch(meta.download_url, { headers: { authorization: `Bearer ${pat}` } });
  if (!dl.ok) throw new Error(`GH_GET_DL_${dl.status}`);
  return dl.text();
}

/** ⛔ SNG-552 — AN ERROR CODE IS NOT A REASON. `GH_PUT_422` is what Erik's play surface showed for fifteen
 *  hours while his save stopped going up, and it named a status, not a cause. GitHub sends the cause in the
 *  response body — `{message, errors:[…]}` — and this threw it away, so the one party who could act on it
 *  (me, reading his screenshot) got a number. ⚠️ THIS IS SNG-549's LESSON ON THE WRITE SIDE: that read made
 *  "I could not see it" and "it is not there" the same answer; this write made every possible refusal the
 *  same answer. The body is now carried into the thrown message and onto the play surface. */
async function ghErrorText(res) {
  try {
    const body = await res.json();
    const detail = Array.isArray(body?.errors) ? body.errors.map(e => e?.message || e?.code || e?.field).filter(Boolean).join("; ") : "";
    return [body?.message, detail].filter(Boolean).join(" — ").slice(0, 300);
  } catch { return ""; }
}

/** ⛔ CCODE-394 — A TAB RUNNING AN OLD BUILD DOES NOT WRITE. Both write paths pass through here, so nothing can write around it.
 *  The refusal is a THROW: every caller already treats a failed push as "not written" and retries or reports, which is exactly the
 *  outcome wanted — the write happens again on the player's next action, with the new code. `engine/build.js` tells the app, which
 *  reloads at a safe moment. ⚠️ An unreachable `version.json` is not a verdict: `staleBuild` answers false and the write proceeds. */
async function refuseIfStale(path) {
  const s = await staleBuild();
  if (s.stale) throw new Error(`GH_STALE_BUILD_${path}: this tab runs ${s.running} and ${s.deployed} is deployed — it must reload before it writes`);
}

async function ghPut(path, contentStr, message, sha = null) {
  await refuseIfStale(path);
  const { owner, repo, pat } = getSyncConfig();
  const body = { message, content: btoa(unescape(encodeURIComponent(contentStr))) };
  if (sha) body.sha = sha;
  const res = await ghFetch(`${API}/repos/${owner}/${repo}/contents/${path}`, {
    method: "PUT",
    headers: { authorization: `Bearer ${pat}`, accept: "application/vnd.github+json", "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) { const why = await ghErrorText(res); throw new Error(`GH_PUT_${res.status}${why ? `: ${why}` : ""}`); }
  return res.json();
}

/** ⛔ SNG-552 — THE WRITE THAT DOES NOT CARE HOW BIG THE FILE IS.
 *
 *  The contents API is a convenience wrapper with the convenience's limits: it carries the whole file inline as base64 in a
 *  JSON request body, and Silas's save is 1.38MB raw — 1.84MB encoded — on a path that grows ~22KB a day. SNG-549 already had
 *  to move the READ off it for exactly this reason. ⚠️ THE WRITE WAS LEFT ON IT, and it is the half that loses play.
 *
 *  ⛑ THE GIT DATA API IS WHAT GIT ITSELF USES and it has no such ceiling (blobs to 100MB). It costs five calls instead of one,
 *  so it is a FALLBACK, not the default: the contents API stays the fast path and this runs only when that path refuses.
 *
 *  ⛔ AND IT IS STILL COMPARE-AND-SWAP, WHICH IS THE ONLY REASON IT IS SAFE TO USE HERE. The new commit's parent is the head
 *  this function read, and the ref update is NEVER forced — so if anyone (Aevi, a ship, the other device) moved the branch in
 *  between, GitHub refuses it as a non-fast-forward and we retry from a fresh head. ⚠️ A forced ref update would silently
 *  discard whatever landed in the gap, which is the same clobber SNG-549 spent a day undoing. Never force this.
 */
async function ghPutViaGitData(path, contentStr, message) {
  await refuseIfStale(path);   // CCODE-394: the fallback write is a write
  const { owner, repo, pat } = getSyncConfig();
  const base = `${API}/repos/${owner}/${repo}`;
  const h = { authorization: `Bearer ${pat}`, accept: "application/vnd.github+json", "content-type": "application/json" };
  const call = async (url, opts = {}) => {
    const res = await ghFetch(url, { ...opts, headers: h });
    if (!res.ok) { const why = await ghErrorText(res); throw new Error(`GH_GITDATA_${res.status}${why ? `: ${why}` : ""}`); }
    return res.json();
  };
  const repoMeta = await call(base);
  const branch = repoMeta?.default_branch || "main";
  // the blob first: it is the only call carrying the payload, and it is content-addressed, so a retry re-uses it
  const blob = await call(`${base}/git/blobs`, { method: "POST", body: JSON.stringify({ content: btoa(unescape(encodeURIComponent(contentStr))), encoding: "base64" }) });
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await call(`${base}/git/ref/heads/${branch}`);
    const headSha = ref?.object?.sha;
    const headCommit = await call(`${base}/git/commits/${headSha}`);
    const tree = await call(`${base}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: headCommit?.tree?.sha, tree: [{ path, mode: "100644", type: "blob", sha: blob.sha }] }) });
    const commit = await call(`${base}/git/commits`, { method: "POST", body: JSON.stringify({ message, tree: tree.sha, parents: [headSha] }) });
    try {
      // ⛔ force:false — a non-fast-forward must FAIL and be retried onto the new head, never overwrite it.
      await call(`${base}/git/refs/heads/${branch}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
      return { commit: commit.sha, via: "git-data" };
    } catch (err) {
      if (attempt === 2 || !/GITDATA_422/.test(err.message)) throw err;   // someone else moved the branch: rebuild on the new head
    }
  }
}

/** List file names in a repo directory. Returns [] if missing. */
export async function ghList(path) {
  const meta = await ghGet(path);
  if (Array.isArray(meta)) return meta.map(f => f.name);
  // ⛔ CCODE-465 — A 404 IS TWO DIFFERENT FACTS AND THIS RETURNED THE SAME EMPTY LIST FOR BOTH. "There is
  // nothing at that path yet" and "we cannot see this repository at all" are opposite answers, and the second
  // is what a WRONG OR UNDER-SCOPED TOKEN looks like: ⚠️ GitHub answers a private repo with 404, never 403,
  // so as not to leak that it exists. So a mistyped token produced "No players found in the shared repo yet —
  // make a character here and it'll sync up", which is a sentence about an empty repo, told to somebody whose
  // characters were all sitting in it. ⛑ Ask the repo root: if that cannot be seen either, say so.
  if (meta === null) {
    let root = null;
    try { root = await ghGet(""); } catch { throw new Error("GH_NO_REPO"); }
    if (root === null) throw new Error("GH_NO_REPO");
  }
  return [];
}

/** ⛔ CAN WE SEE THE REPO, AND IS THE TOKEN ACCEPTED — in words, not in a status code. Courtney entered a
 *  token on her phone and the app told her neither that it worked nor that it did not; there was no way for
 *  anyone to find out short of reading a network tab. ⚠️ Never throws: every answer is an answer. */
export async function checkSync() {
  const { owner, repo, pat } = getSyncConfig();
  if (!owner || !repo) return { ok: false, why: "No owner or repository is set." };
  if (!pat) return { ok: false, why: "No access token is set, so only a public repository could be read." };
  let players = null;
  try { players = await ghList("players/"); }
  catch (e) {
    const code = String(e?.message || e);
    if (code === "GH_NO_REPO") return { ok: false, why: `Cannot see ${owner}/${repo}. Check the owner and the repository name — and note that a PRIVATE repository answers "not found" to a token that cannot read it, so this is what a wrong or under-scoped token looks like too.` };
    if (/_(401|403)$/.test(code)) return { ok: false, why: "The access token was refused. Check it was pasted whole, and that it has contents access to this repository." };
    return { ok: false, why: `Could not reach GitHub (${code}).` };
  }
  return { ok: true, why: players.length
    ? `Connected to ${owner}/${repo} — ${players.length} player${players.length === 1 ? "" : "s"} in the shared world.`
    : `Connected to ${owner}/${repo}, and it holds no players yet. Make a character here and it will sync up.` };
}

/** ⛔ SNG-554 — THE ANSWER, IN GITHUB'S OWN WORDS: `Invalid request. "sha" wasn't supplied.`
 *
 *  That sentence reached us only because SNG-552 stopped throwing the response body away, and it names a cause none of my
 *  three guesses had: not the payload, not the token, not the branch. ⛑ THE WRITE WAS FINE. THE READ THAT FEEDS IT WAS NOT.
 *
 *  `pushOwnedFile` takes the sha from `ghGet(path)` — a single-file contents GET — and that endpoint stops answering usefully
 *  for a file over 1MB. With no sha, the PUT is a CREATE, and GitHub refuses a create over a file that already exists. So the
 *  save silently stopped going up the moment it crossed a megabyte, and every retry re-read the same unusable answer.
 *  ⚠️ THIS IS THE THIRD FACE OF ONE DEFECT. SNG-549: the 1MB read returned no CONTENT. SNG-552: the write carried no REASON.
 *  This: the same read returns no SHA. Each time the missing thing was read as an ordinary value — "", null, absent — instead
 *  of as an answer the API declined to give.
 *
 *  ⛑ THE DIRECTORY LISTING HAS NO SUCH LIMIT. `GET /contents/<dir>` returns every entry's sha whatever the file's size,
 *  because it never carries content. One extra call, only on the path where the cheap read came back shaless.
 */
async function shaFor(path, { fresh = false } = {}) {
  const meta = await ghGet(path, { fresh });
  if (meta && meta.sha) return meta.sha;                       // the ordinary path — one call, unchanged
  if (meta == null) return null;                               // genuine 404: the file is new, and a create is CORRECT
  // ⚠️ 200 WITHOUT A SHA IS NOT "NO FILE". It is the API declining to describe a file it knows is there, and treating it as
  // absence is exactly what turned this into a create. Ask the parent directory, which answers for any size.
  const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
  const name = path.slice(path.lastIndexOf("/") + 1);
  const listing = await ghGet(dir, { fresh });
  if (!Array.isArray(listing)) throw new Error(`GH_NO_SHA_${path}`);
  const entry = listing.find(f => f?.name === name);
  if (!entry) return null;                                     // really is not there
  if (!entry.sha) throw new Error(`GH_NO_SHA_${path}`);         // ⛔ never fall through to a shaless PUT
  return entry.sha;
}

/** Read a JSON file from the shared repo. ⛔ SNG-549: null now means ONE thing — the file is not there (404). Anything else
 *  THROWS, because the old `catch { return null }` turned "the API would not give me the body" into "there is no remote", and
 *  both of this module's protections are built on that distinction: the pull adopts a newer remote, and the push refuses to
 *  clobber one. Neither can be right about a remote it silently failed to read. */
export async function fetchRepoJSON(path) {
  const body = await ghGetRaw(path);
  if (body == null) return null;                             // 404 — genuinely absent
  try {
    return JSON.parse(body);
  } catch (err) {
    throw new Error(`GH_GET_UNPARSEABLE_${path}: ${err?.message || "bad JSON"}`);
  }
}

/** Read this month's (and optionally last month's) shared ledger events. */
export async function fetchLedger(monthsBack = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsBack);
  const month = d.toISOString().slice(0, 7);
  return (await fetchRepoJSON(`world/ledger/${month}.json`)) || [];
}

/** ⛔ SNG-595 — THE MONTHS A READ ACTUALLY NEEDS, not just this one. `fetchLedger(0)` opened a single file, so from
 *  the first of every month the previous month's rows were unreadable by anything — 15 of Silas's 23 deeds, the whole
 *  story another player asked about. A month with no file (404) is an empty month, never an error. */
export async function fetchLedgerMonths(months = []) {
  const out = [];
  for (const m of months) {
    if (!/^\d{4}-\d{2}$/.test(String(m))) continue;
    const rows = await fetchRepoJSON(`world/ledger/${m}.json`);
    if (Array.isArray(rows)) out.push(...rows);
  }
  return out;
}

/** ⛔ SNG-595 — EVERY MONTH THE LEDGER HAS, for the reader keyed by PERSON: a traveler's record is their whole public
 *  history, and no deed of theirs is less theirs for being old.
 *  ⛑ A PAST MONTH IS NEVER WRITTEN AGAIN — `appendLedger` only ever names the current month's file — so a caller may
 *  pass a `closed` Map and each past month is fetched once per session instead of once per tick. */
export async function fetchLedgerAll({ now = new Date(), closed = null } = {}) {
  const cur = new Date(now).toISOString().slice(0, 7);
  const months = (await ghList("world/ledger")).map(n => /^(\d{4}-\d{2})\.json$/.exec(n)?.[1]).filter(Boolean).sort();
  const out = [];
  for (const m of months) {
    if (closed && m < cur && closed.has(m)) { out.push(...closed.get(m)); continue; }
    const rows = await fetchRepoJSON(`world/ledger/${m}.json`);
    const list = Array.isArray(rows) ? rows : [];
    if (closed && m < cur) closed.set(m, list);
    out.push(...list);
  }
  return out;
}

/** Write a file the caller EXCLUSIVELY OWNS (character/profile). Retries once on
 *  SHA conflict with a cold re-read — same 409/422 discipline as Tether. */
export async function pushOwnedFile(path, obj, message) {
  const text = JSON.stringify(obj, null, 2);
  // ⛔ SNG-554: `shaFor`, not `ghGet(path)?.sha`. Over 1MB the single-file read answers without a sha, and a PUT with no sha
  // is a CREATE — which GitHub refuses over an existing file, which is how Silas's save stopped going up for sixteen hours.
  const existing = await shaFor(path);
  try {
    return await ghPut(path, text, message, existing);
  } catch (err) {
    if (/GH_PUT_(409|422)/.test(err.message)) {
      // a stale sha is the ordinary cause and a cold re-read is the ordinary cure — try that first
      try {
        const fresh = await shaFor(path);
        return await ghPut(path, text, message, fresh);
      } catch (err2) {
        // ⛔ SNG-552 — TWICE, WITH A FRESH SHA, IS NOT A SHA PROBLEM. Erik's save stopped going up for fifteen
        // hours on a repeated 422 that a re-read could never fix, because the contents API was refusing the
        // PAYLOAD, not the version. ⚠️ The size of a character is not something the player can do anything
        // about, and it only ever goes up — so the last resort is the API that has no size opinion at all.
        // The thrown detail is kept either way: if the fallback also fails, the player sees BOTH reasons.
        if (!/GH_PUT_(409|422)/.test(err2.message)) throw err2;
        try {
          return await ghPutViaGitData(path, text, message);
        } catch (err3) {
          throw new Error(`${err2.message} · and the git-data fallback: ${err3?.message || "failed"}`);
        }
      }
    }
    throw err;
  }
}

/** ⛔ CCODE-386 — THE READ A MERGE RESTS ON, AND IT MAY NOT READ BLIND. `pushMergedFile` and `appendLedger` were the last two readers
 *  still on the shape SNG-549 retired: the envelope, base64, and `catch { remote = null }`. ⚑ Over a megabyte the envelope's content is
 *  empty, and a body that will not parse became "there is no remote" — and a merge computed against "no remote" is written over every
 *  player's file. Every shared-world file goes through here: the regions, the arcs, the canon, the fates and people, the holds, the
 *  travelers, the invitations, the feed, the ledger.
 *  ⛑ The VERSION FIRST, THEN THE BODY: the envelope when it carries both; over a megabyte, the sha from `shaFor` and then the raw body,
 *  read AFTER it — so a body newer than its sha can only make the write fail and retry, never clobber. Both reads revalidate.
 *  ⛔ AND A BODY THAT WILL NOT PARSE THROWS. An unreadable remote is an error, never an empty one. Returns { remote, sha }. */
async function readForMerge(path) {
  const parse = (text) => {
    try { return JSON.parse(text); }
    catch (err) { throw new Error(`GH_MERGE_UNREADABLE_${path}: ${err?.message || "bad JSON"}`); }
  };
  const meta = await ghGet(path, { fresh: true });
  if (meta == null) return { remote: null, sha: null };                 // a genuine 404: the file is new, and a create is correct
  if (meta.sha && meta.content && String(meta.content).trim()) {
    return { remote: parse(decodeURIComponent(escape(atob(String(meta.content).replace(/\n/g, ""))))), sha: meta.sha };
  }
  const sha = meta.sha || await shaFor(path, { fresh: true });
  if (!sha) throw new Error(`GH_NO_SHA_${path}`);
  const body = await ghGetRaw(path, { fresh: true });
  if (body == null) throw new Error(`GH_MERGE_VANISHED_${path}`);          // described a moment ago and gone now: retry, never create
  return { remote: parse(body), sha };
}

/** How big a shared file may grow before the contents API will not take it whole. A merged write above this is refused out loud: the
 *  git-data write `pushOwnedFile` falls back to is compare-and-swap on the BRANCH, not on the file, so it cannot guard a merge. */
const SHARED_WRITE_LIMIT = 950000;

/** Read-MERGE-write a SHARED file safely (region state, shared canon). Unlike pushOwnedFile
 *  (single-writer files), this re-runs mergeFn against the FRESHLY-read remote on every attempt,
 *  so two clients writing concurrently never clobber each other — the loser's write re-merges
 *  onto the winner's. mergeFn(remoteParsedOrNull) → the object to write. Returns the PUT result,
 *  or null if mergeFn yields null (nothing to write). Up to 3 attempts on SHA conflict. */
export async function pushMergedFile(path, mergeFn, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { remote, sha } = await readForMerge(path);   // ⛔ CCODE-386: never merged against a remote it could not read
    const merged = mergeFn(remote);
    if (merged == null) return null;
    const text = JSON.stringify(merged, null, 2);
    if (text.length > SHARED_WRITE_LIMIT) throw new Error(`GH_SHARED_TOO_LARGE_${path}: ${text.length} characters — a shared file this size needs a write that can compare its own version`);
    try {
      return await ghPut(path, text, message, sha);
    } catch (err) {
      if (!/409|422/.test(err.message) || attempt === 2) throw err;
    }
  }
}

/** The same deed, told twice: who, the moment to the millisecond, and the words. A row with no moment is never taken for another. */
export function ledgerRowKey(r) { return r?.at ? `${r.who}|${r.at}|${r.what}` : Symbol("untimed"); }

/** Append events to this month's ledger file. Read-modify-write with retry —
 *  append-only means a retry can never destroy someone else's entry.
 *  ⛑ CCODE-745: a row the month already holds is left out, so a send whose answer was lost can simply be sent again. */
export async function appendLedger(events, characterId) {
  if (!events?.length) return null;
  const month = new Date().toISOString().slice(0, 7);
  const path = `world/ledger/${month}.json`;
  for (let attempt = 0; attempt < 3; attempt++) {
    // ⛔ CCODE-386: `catch { arr = [] }` WAS A MONTH OF EVERYONE'S DEEDS ONE UNREADABLE ANSWER FROM GONE — the empty list, plus this
    // pass's rows, written over the file. The month is read the way every merge is now, or the append does not happen.
    const { remote, sha } = await readForMerge(path);
    if (remote != null && !Array.isArray(remote)) throw new Error(`GH_LEDGER_NOT_A_LIST_${path}`);
    const arr = Array.isArray(remote) ? [...remote] : [];
    const held = new Set(arr.map(ledgerRowKey)), fresh = events.filter(e => !held.has(ledgerRowKey(e)));
    if (!fresh.length) return { already: events.length };
    arr.push(...fresh);
    try {
      return await ghPut(path, JSON.stringify(arr, null, 2), `ledger: ${fresh.length} event(s) from ${characterId}`, sha);
    } catch (err) {
      if (!/409|422/.test(err.message) || attempt === 2) throw err;
    }
  }
}

// ---------- SNG-BATCH-7 Phase 2: cross-device load-latest with a stale-overwrite guard ----------

function charPath(playerKey, id) { return `characters/${playerKey}/${id}.json`; }

/** Fetch a character's authoritative remote state (or null). */
export async function fetchRemoteCharacter(playerKey, characterId) {
  return fetchRepoJSON(charPath(playerKey, characterId));
}

/** PURE. Decide which of two versions of the same character wins, and whether it's a
 *  genuine both-advanced conflict. NEWER WINS (updatedAt primary, rev tiebreak). A
 *  conflict is only flagged when BOTH sides advanced past a known common sync point
 *  (syncedAt) — then the loser must be preserved, never silently dropped.
 *  Returns { winner, loser, conflict, reason }. loser is non-null ONLY on conflict. */
/** ⚠️ HOW FAR AHEAD IS EVIDENCE RATHER THAN NOISE. Below this, two copies are simply two devices saving at
 *  different rhythms and the clock decides; above it, one copy demonstrably has writes the other never saw. */
export const REV_LEAD = 8;

/** ⛔ CCODE-1106 (Aevi's P111, S65): THE STAMPS THIS DEVICE IS SENDING ARE A SHORT LIST, NOT ONE SLOT. A second save was noted before the first one's answer came,
 *  so the one slot was written over, and the copy that landed was taken for another device's: a false "another device", and a 600 KB recovery copy each time, till
 *  the store was full. The last four are kept; a good note clears its own stamp and every one before it. Pure. */
export const PUSH_TRYING_MOST = 4;
const stampsOf = (prev) => [].concat(prev?.trying ?? []).map(Number).filter(n => Number.isFinite(n) && n > 0);
export function tryingWith(prev, sent) { const s = Number(sent), was = stampsOf(prev).filter(n => n !== s); return (Number.isFinite(s) && s > 0 ? [...was, s] : was).slice(-PUSH_TRYING_MOST); }
export function tryingAfter(prev, info) { const s = Number(info?.sent); return info?.ok && Number.isFinite(s) ? stampsOf(prev).filter(n => n > s) : stampsOf(prev); }
/** …and a refusal for a copy no newer than one that has already gone up says nothing: its answer came late (F299). `prev` holds `lastOkRev`. Pure. */
export const refusalOvertaken = (info, prev = info) => !!info && !info.ok && Number(info.rev) > 0 && Number(prev?.lastOkRev) >= Number(info.rev);

export function resolveSaveConflict(local, remote, { ownPush = null } = {}) {
  if (!remote) return { winner: local, loser: null, conflict: false, reason: "no-remote" };
  if (!local) return { winner: remote, loser: null, conflict: false, reason: "no-local" };
  const lu = local.updatedAt || 0, ru = remote.updatedAt || 0;
  // ⛔ CCODE-849 (Aevi's P89, F265): THE COPY UP THERE WAS THIS DEVICE'S OWN. `syncedAt` was only ever set when a copy was taken FROM the
  // repo, never when this device's own push landed, so nine hours after the last adopt, every reopening found "both sides moved": this
  // device's last push looked like another device's work, the player read "the other device's copy was saved as a recovery copy" on a
  // phone that was the only device, and 330 KB went into the browser each time. `ownPush` is the `updatedAt` this device last saw land;
  // a remote that is exactly that is the common point. Another device's push has a stamp of its own, and still makes a conflict.
  // AEVI P111: `ownPush` may be several stamps (the last that landed, and the one a closing tab was sending); a remote that is any of them is ours
  const synced = Math.max(local.syncedAt || 0, ownPush != null && [].concat(ownPush).some(s => Number(s) === ru) ? ru : 0);
  const conflict = synced > 0 && lu > synced && ru > synced && lu !== ru; // both moved since last common sync
  // ⛔ A DECISIVE REV LEAD BEATS THE CLOCK, because `rev` is the stronger evidence and was never consulted.
  // `saveCharacter` increments it on every write — "a monotonic rev so cross-device load-latest can tell
  // which copy is fresher" — and this function only ever read it to break an `updatedAt` TIE, which two real
  // writes essentially never produce. ⚠️ Measured on a real save: the good copy was rev 1834 and the stale tab
  // that overwrote it twice was rev 1790 then 1797 — the counter went BACKWARDS by 44 while the clock went
  // forwards by an hour, and the clock won both times.
  // ⚑ A COUNTER CANNOT GO BACKWARDS ON A GENUINE DESCENDANT. A clock can: skew, or a tab that resumes from
  // stale state and stamps `now` over history it never had.
  // ⛑ THE MARGIN IS WHAT KEEPS THIS HONEST. Two devices that genuinely diverge both increment, and a small
  // difference means only that one autosaved more often — that is not evidence, so it falls through to the
  // clock exactly as before.
  const lr = local.rev || 0, rr = remote.rev || 0;
  // ⛔ SNG-549 — AND THE GAME'S OWN STATE IS THE STRONGEST EVIDENCE OF ALL, stronger than either counter. Experience, level and
  // the world's day only ever go FORWARD in play. A copy behind on all three is a copy that has not seen what the other has seen,
  // whatever its clock says and whatever its save counter says. ⚠️ Measured on the overwrite this was written for: the stale phone
  // copy was level 31 / 3032xp / day 16 against level 33 / 3200xp / day 18 — behind on every one, and it still won.
  // ⛑ ALL THREE, AND STRICTLY. Any one of them alone is a bad witness (a repair may lower a level, a day may be re-stamped), and
  // requiring unanimity means a genuinely divergent pair of saves — where each has something the other lacks — falls straight
  // through to the counter and the clock, exactly as before.
  // ⚠️ `num` IS DEFINED HERE because this module has no helpers of its own — `node --check` passes an undefined identifier
  // happily and it would have thrown at the first sync, on the one path a player cannot see failing.
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const behind = (a, b) => num(a?.xp) < num(b?.xp) && num(a?.level) < num(b?.level) && num(a?.clock?.day) < num(b?.clock?.day);
  const localBehind = behind(local, remote), remoteBehind = behind(remote, local);
  const remoteWins = (localBehind && !remoteBehind) ? true
    : (remoteBehind && !localBehind) ? false
    : (rr > lr + REV_LEAD) ? true
    : (lr > rr + REV_LEAD) ? false
    : (ru > lu || (ru === lu && rr > lr));
  const winner = remoteWins ? remote : local;
  const loser = remoteWins ? local : remote;
  return {
    winner, loser: conflict ? loser : null, conflict,
    reason: remoteWins ? "remote-newer" : "local-newer",
    // ⚠️ WHY IT DECIDED, because "the other copy won" is not a thing a player or a log can act on.
    why: (localBehind && !remoteBehind) ? "local is behind on xp, level and world day"
      : (remoteBehind && !localBehind) ? "remote is behind on xp, level and world day"
      : (rr > lr + REV_LEAD || lr > rr + REV_LEAD) ? "a decisive rev lead" : "the clock",
  };
}

/** PUSH GUARD: never let a stale local overwrite a fresher remote. Re-reads remote and
 *  refuses the write if remote is newer than what we're about to push. Returns
 *  { ok, reason, remote? }. */
export async function pushCharacterGuarded(character, { fetch = fetchRepoJSON, push = pushOwnedFile, enabled = syncEnabled } = {}) { // registry:internal
  if (!enabled()) return { ok: false, reason: "sync-off" };
  const path = charPath(character.playerKey, character.id);
  // ⛔ SNG-549 — FAIL CLOSED. This read used to answer `null` for BOTH "the file is not there" and "I could not read it", and a
  // save over 1MB always took the second road: the API stops sending inline content, the parse threw, and the catch said null.
  // ⚠️ SO THE GUARD BELOW WAS SKIPPED ENTIRELY — `if (remote && …)` — and a four-day-old phone copy overwrote a save 267 revs
  // ahead of it. A guard that passes when it cannot see is not a guard. `fetchRepoJSON` throws now; this refuses on the throw,
  // because the one thing we must never do on an unreadable remote is write over it.
  let remote;
  try { remote = await fetch(path); }
  catch (err) { return { ok: false, reason: "remote-unreadable", why: err?.message || "could not read the remote copy" }; }
  // ⛔ THE SAME RESOLVER AS THE LOAD, OR THE LOAD'S RULE MEANS NOTHING. This guard judged "fresher" by the
  // clock alone, and a tab being played always has the newer clock — so a stale copy with a LOWER rev pushed
  // over a higher-rev remote three times on 2026-09-06 (1853 over 2500, then 1858, then 1794 over 1858).
  // A decisive rev lead now refuses here exactly as it adopts there; inside the margin, the clock decides as before.
  if (remote && resolveSaveConflict(character, remote).reason === "remote-newer") {
    return { ok: false, reason: "remote-newer", remote }; // guard fires: don't clobber a fresher remote
  }
  // ⛔ CCODE-773 (Aevi's F113 → P41): THE SAME BYTES ARE NOT A SAVE. Idle tabs wrote 67 of 136 `save:` commits on 12-12 with no file changed, each a run of
  // every check on main. The remote copy is already in hand here, so the comparison costs nothing.
  if (remote && sameBody(remote, character)) return { ok: true, reason: "unchanged" };
  await push(path, character, `save: ${character.name}`);
  return { ok: true, reason: "pushed" };
}
/** Would writing `b` over `a` change the file? Compared as it would be written. Pure. */
export function sameBody(a, b) { try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; } }
/** The last profile this page put up, by player key. A page that has put nothing up yet writes once, as it always did. */
const _profileUp = new Map();

/** Best-effort character + profile backup. Character push goes through the stale-overwrite
 *  guard; a refusal (a fresher remote appeared mid-session) logs and never blocks play —
 *  the next open reconciles it. Failures log, never block play. */
export async function backupSaves(character, profile) {
  if (!syncEnabled()) return { ok: false, reason: "sync-off" };
  // ⛔ SNG-553 — TWO FILES GO UP HERE AND THE PLAYER WAS ONLY EVER TOLD ABOUT ONE.
  //
  // The profile write used to sit INSIDE the character's try. So a character that pushed fine, followed by a profile that
  // threw, returned the PROFILE's error as the character's verdict — and the play surface said "Your save is not going up"
  // about a save that had just gone up. ⚠️ AND THE PROFILE IS SHARED BY EVERY CHARACTER ON A PLAYER KEY, which is how Erik
  // came to see the identical `GH_PUT_422` on Silas (1.38MB, last written last night) and Usnea (410KB, written minutes
  // earlier): one failing file, wearing the name of whichever character happened to be open.
  //
  // ⛔ WORSE, IT ALSO ATE THE GUARD'S ANSWER. `pushCharacterGuarded` REFUSES without throwing — `remote-newer` means "a
  // fresher copy exists, do not clobber it" — and that verdict was discarded by the catch as soon as the profile threw. The
  // one refusal we most need to see, replaced by an unrelated status code.
  //
  // ⛑ SO THEY ARE PUSHED INDEPENDENTLY AND REPORTED SEPARATELY, and every reason now names its own file. A message that
  // cannot say WHICH file failed cannot be acted on, and this one cost a morning of looking at the wrong one.
  let r;
  try {
    r = await pushCharacterGuarded(character);
    if (!r.ok && r.reason === "remote-newer") console.warn("[sync] a fresher remote exists — skipped push to avoid clobber; reopen to reconcile.");
  } catch (err) {
    console.warn("[sync] the character save failed (play continues):", err.message);
    r = { ok: false, reason: err.message, file: "character" };
  }
  if (profile) {
    try {
      let body = JSON.stringify(profile);
      // CCODE-794 (P41, what was left of it): the memory of what went up lives in the page, so the first write after every reload sent the same bytes again
      // (19:51 and 19:53). Ask the repo once. A copy that cannot be read is written over, as before: this file has no guard to fail.
      if (!_profileUp.has(profile.playerKey)) {
        const theirs = await fetchRepoJSON(`players/${profile.playerKey}/profile.json`).catch(() => null);
        // ⛔ CCODE-1152: settings chosen later, on another device or in the shared file, are taken in before this copy goes up over them
        const took = takeLaterSettings(profile, theirs); if (took.length) { r = { ...r, settings: took }; body = JSON.stringify(profile); }
        if (sameBody(theirs, profile)) _profileUp.set(profile.playerKey, body);
      }
      if (_profileUp.get(profile.playerKey) !== body) {   // CCODE-773 (P41): 132 of 136 `profile:` commits on 12-12 changed nothing
        await pushOwnedFile(`players/${profile.playerKey}/profile.json`, profile, `profile: ${profile.playerKey}`);
        _profileUp.set(profile.playerKey, body);
      }
    } catch (err) {
      console.warn("[sync] the profile failed (play continues):", err.message);
      // ⚠️ THE CHARACTER'S VERDICT SURVIVES THIS. A failed profile is worth saying out loud — it carries the character list —
      // but it is not the save, and it must never again be able to overwrite the save's answer with its own.
      if (r?.ok) return { ok: true, reason: "pushed", profileFailed: err.message, file: "profile", ...(r.settings ? { settings: r.settings } : {}) };
      return { ...r, profileFailed: err.message };
    }
  }
  return r;
}
