// engine/glasspanel.js — the glass's card, as a window of its own: moved, sized and folded (CCODE-1177).
//
// ⛔ ERIK, 2026-12-19: "in the glass the info window blocks a lot of view. can we make it resizeable/movable and collapsable?"
// It has a bar along its top. Drag the bar to move it; drag a corner to size it; tap the bar, or its arrow, to fold it down to its name, and again to open it. Folded, it stays folded while you tap other things, and says what
// each is. What was done to it is kept for that size of screen, and one button puts it back. It never covers the buttons under it, and can't be lost off an edge.

const GAP = 6, LEAST = { w: 210, h: 130 };
const clamp = (x, a, b) => Math.max(a, Math.min(Math.max(a, b), x));
/** A shape that fits: its size first, then where it stands, inside the glass, under whatever stands along its top (`top`) and above the bar. `at`: `{ W, H, bar, top }`. Pure → `{ x, y, w, h }`. */
export function fitPanel(shape, at) {
  const top = at.top || GAP, roomW = at.W - GAP * 2, roomH = at.H - (at.bar || 0) - top - GAP - 12, w = clamp(Math.round(shape.w), Math.min(LEAST.w, roomW), roomW), h = clamp(Math.round(shape.h), Math.min(LEAST.h, roomH), roomH);
  return { x: clamp(Math.round(shape.x), GAP, GAP + roomW - w), y: clamp(Math.round(shape.y), top, top + roomH - h), w, h };
}
/** Moved by so much. Pure. */
export const movePanel = (from, dx, dy, at) => fitPanel({ ...from, x: from.x + dx, y: from.y + dy }, at);
/** Sized from a corner: `"nw"`, the top left, keeps the bottom right where it is; `"se"` keeps the top left. Pure. */
export function sizePanel(from, corner, dx, dy, at) {
  if (corner === "se") { const w = clamp(from.w + dx, LEAST.w, at.W - GAP - from.x), h = clamp(from.h + dy, LEAST.h, at.H - (at.bar || 0) - GAP - 12 - from.y); return fitPanel({ ...from, w, h }, at); }
  const right = from.x + from.w, bottom = from.y + from.h, w = clamp(from.w - dx, LEAST.w, right - GAP), h = clamp(from.h - dy, LEAST.h, bottom - (at.top || GAP)); return fitPanel({ x: right - w, y: bottom - h, w, h }, at);
}
/** Which screen it is: what suits a phone isn't kept for a desk. Pure. */
export const screenOf = (W) => (W > 720 ? "wide" : "small");

export const PANEL_CSS = `#panel{position:absolute;right:12px;top:12px;width:min(330px,calc(100% - 24px));max-height:calc(100% - var(--bar,38px) - 36px);display:none;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:14px;z-index:4;backdrop-filter:blur(8px)}
#panel.set{right:auto;bottom:auto;max-height:none}
#grip{display:flex;align-items:center;gap:2px;flex:none;min-height:34px;padding:0 4px 0 12px;cursor:grab;touch-action:var(--hands,none);user-select:none;-webkit-user-select:none;border-radius:14px 14px 0 0}
#grip:active{cursor:grabbing}#grip:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}
#ptitle{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:15px}
#ptitle.bar::before{content:"";display:block;width:42px;height:4px;margin:0 auto;border-radius:4px;background:var(--line)}
#grip button{flex:none;width:34px;height:34px;padding:0;background:none;border:0;border-radius:8px;font-size:17px;line-height:1;color:var(--dim)}#grip button:hover{color:var(--ink)}
#pclose{display:contents}
.corner{position:absolute;width:28px;height:28px;touch-action:var(--hands,none);z-index:1}
#nw{left:-8px;top:-8px;cursor:nwse-resize}#se{right:-8px;bottom:-8px;cursor:nwse-resize}
#nw::before,#se::before{content:"";position:absolute;width:9px;height:9px;border:solid var(--dim)}#nw::before{left:12px;top:12px;border-width:2px 0 0 2px;border-radius:4px 0 0 0}#se::before{right:12px;bottom:12px;border-width:0 2px 2px 0;border-radius:0 0 4px 0}
#panel.folded #card,#panel.folded .corner{display:none!important}#panel.folded{height:auto!important}
@container (max-width:720px){#panel{top:auto;bottom:calc(var(--bar,38px) + 24px);right:8px;left:8px;width:auto;max-height:50%}#grip{min-height:40px}#grip button{width:40px;height:40px;font-size:19px}.corner{width:40px;height:40px}#nw{left:-12px;top:-12px}#se{right:-12px;bottom:-12px}#nw::before{left:18px;top:18px}#se::before{right:18px;bottom:18px}}`;
export const PANEL_BODY = `<div id="panel"><div id="grip" tabindex="0" role="group" aria-label="The card. Drag to move it, or use the arrow keys; with Shift, they size it."><span id="ptitle" class="bar"></span><button id="pback" title="Put it back where it was" aria-label="Put the card back where it was" hidden>⇲</button><button id="pfold" title="Fold it away" aria-label="Fold the card away" aria-expanded="true">▾</button><span id="pclose"></span></div><div id="card"></div><span class="corner" id="nw" aria-hidden="true"></span><span class="corner" id="se" aria-hidden="true"></span></div>`;

/** The window round the card. `kept(screen)` → the shape it was left in, and `keep(screen, shape)` keeps one. → `{ frame() }`, to be called whenever the card has been written. */
export function panelOf(root, host, { kept = () => null, keep = () => {} } = {}) {
  const $ = (id) => root.getElementById(id), panel = $("panel"), card = $("card"), grip = $("grip"), title = $("ptitle"), fold = $("pfold"), back = $("pback"), close = $("pclose"); let shape = null, folded = false, screen = null;
  const at = () => ({ W: host.clientWidth || 600, H: host.clientHeight || 600, bar: $("bar")?.offsetHeight || 38, top: host.clientWidth > 720 ? GAP : 92 });   // on a phone the way out (closer, further off, all of it) is along the top, and stays in sight
  const here = () => { const p = panel.getBoundingClientRect(), h = host.getBoundingClientRect(), k = h.width ? (host.clientWidth || h.width) / h.width : 1; return { x: (p.left - h.left) * k, y: (p.top - h.top) * k, w: p.width * k, h: p.height * k }; };
  const put = () => {
    const s = shape && fitPanel(shape, at()); panel.classList.toggle("set", !!s); panel.classList.toggle("folded", folded); for (const [k, v] of [["left", s?.x], ["top", s?.y], ["width", s?.w], ["height", s?.h]]) panel.style[k] = v == null ? "" : `${v}px`;
    fold.textContent = folded ? "▴" : "▾"; fold.setAttribute("aria-expanded", String(!folded)); fold.title = folded ? "Open it" : "Fold it away"; fold.setAttribute("aria-label", folded ? "Open the card" : "Fold the card away"); back.hidden = !s;
    const h2 = card.querySelector("h2"); title.textContent = folded ? h2?.textContent || "More" : ""; title.classList.toggle("bar", !folded);
  };
  const save = () => keep(screen, shape || folded ? { ...(shape || {}), ...(folded ? { folded: true } : {}) } : null);
  const load = () => { const s = screenOf(at().W); if (s === screen) return; screen = s; const k = kept(s); folded = !!k?.folded; shape = k && [k.x, k.y, k.w, k.h].every(Number.isFinite) ? { x: k.x, y: k.y, w: k.w, h: k.h } : null; };
  const toggle = () => { folded = !folded; put(); save(); };
  const hold = (el, how, tap) => el.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest("button")) return; e.preventDefault(); const x = e.clientX, y = e.clientY, whole = folded && shape ? { ...shape } : here(); let moved = false; if (folded && !shape) whole.h = Math.max(LEAST.h, card.scrollHeight ? Math.min(card.scrollHeight + 40, at().H * 0.5) : LEAST.h);
    try { el.setPointerCapture(e.pointerId); } catch { /* a pointer that has gone */ }
    const go = (ev) => { const dx = ev.clientX - x, dy = ev.clientY - y; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; shape = how(whole, dx, dy); put(); };
    const end = (ev) => { el.removeEventListener("pointermove", go); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); if (moved) save(); else if (ev.type === "pointerup") tap?.(); };
    el.addEventListener("pointermove", go); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  });
  hold(grip, (from, dx, dy) => movePanel(from, dx, dy, at()), toggle); hold($("nw"), (from, dx, dy) => sizePanel(from, "nw", dx, dy, at())); hold($("se"), (from, dx, dy) => sizePanel(from, "se", dx, dy, at()));
  fold.addEventListener("click", toggle); back.addEventListener("click", () => { shape = null; put(); save(); });
  grip.addEventListener("keydown", (e) => { if (e.target !== grip) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); return; } const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d || folded) return; e.preventDefault(); shape = e.shiftKey ? sizePanel(shape || here(), "se", d[0], d[1], at()) : movePanel(shape || here(), d[0], d[1], at()); put(); save(); });
  return { frame() { load(); const on = card.style.display !== "none" && !!card.innerHTML; panel.style.display = on ? "flex" : "none"; const x = card.querySelector(":scope > .x"); close.textContent = ""; if (x) close.appendChild(x); if (on) put(); } };
}
