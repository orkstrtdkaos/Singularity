// engine/pagezoom.js — the way back out when the phone itself has zoomed in (CCODE-1177).
//
// ⛔ ERIK, 2026-12-19: "on the phone, when in the glass i sometimes got stuck inside a zoomed glass window without being able to see the clickable areas outside it to zoom back out. same for the skill circle."
//
// BEFORE: the glass, the wheel and the maps take every finger on them, because one finger turns them and two zoom them. That is right until the BROWSER is what is zoomed: a pinch that began on a card, or an iPhone going in
// on a small text box. Then the picture fills the window, every finger lands on it, and no finger can take the page back out.
// NOW, while the page is zoomed, those surfaces give the fingers back to the browser (`--hands`, read by their `touch-action`; `pageZoomed()`, read by the ones that listen for themselves), and a button that says so stands in
// the corner of what can be seen, whatever is under it. It is only there over a surface that takes fingers: zooming in to read is nobody's business.

const EDGE = 10;
/** Is the browser itself zoomed in? `vv` is the window's visual viewport. Pure. */
export const isZoomed = (vv) => Number(vv?.scale) > 1.04;
/** Where the button goes, so that it is the same size to the eye at any zoom, in the top right of what can be seen: `{ left, top, scale }` in page pixels. Pure. */
export function wayOutAt(vv, width = 150) { const s = Math.max(1, Number(vv?.scale) || 1); return { left: (Number(vv?.offsetLeft) || 0) + (Number(vv?.width) || 0) - (width + EDGE) / s, top: (Number(vv?.offsetTop) || 0) + EDGE / s, scale: 1 / s }; }
const now = (win) => win?.visualViewport || null;
/** …as things stand. */
export const pageZoomed = (win = typeof window === "undefined" ? null : window) => isZoomed(now(win));
/** Back to the page as it was: a browser holds to `maximum-scale` the moment it is told, and is told to let go of it again straight after, so anybody can still zoom in to read. */
export function zoomPageOut(doc = document, later = setTimeout) {
  const m = doc.querySelector('meta[name="viewport"]'); if (!m) return false; const was = m.dataset.was || m.content; m.dataset.was = was;
  m.content = "width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1"; later(() => { m.content = was; delete m.dataset.was; }, 450); return true;
}
/** Watch for it. `surface()`: is there something on the page that takes fingers? */
export function watchPageZoom(win, { surface = () => true } = {}) {
  const vv = now(win), doc = win?.document; if (!vv || !doc) return; let b = null;
  const look = () => {
    const v = now(win), on = isZoomed(v); doc.documentElement.classList.toggle("page-zoomed", on); if (!on || !surface()) { if (b) b.hidden = true; return; }
    if (!b) { b = doc.createElement("button"); b.id = "page-zoom-out"; b.type = "button"; b.textContent = "⤢ Zoom back out"; b.onclick = (e) => { e.stopPropagation(); zoomPageOut(doc); }; doc.body.appendChild(b); }
    b.hidden = false; const at = wayOutAt(v, b.offsetWidth || 150); b.style.left = `${at.left}px`; b.style.top = `${at.top}px`; b.style.transform = `scale(${at.scale})`;
  };
  vv.addEventListener("resize", look); vv.addEventListener("scroll", look); look(); return look;
}
