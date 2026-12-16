// brand.js: the parts every iCustomer Short shares. Scenes live in film.js; this file stays the same from Short to Short.
// Headlines, watermark, stage, camera, the light-sweep hand-off onto the outro, and the safe zone.
import * as E from './engine.js';
const { clamp, seg, ss, ei, back } = E;
export const W = 1080, H = 1920;

// ── Colour ─────────────────────────────────────────────────────────────
export const BLUE = '#2966BC';       // the one accent (iCustomer brand blue)
export const BLUE_TXT = '#6E9FE6';   // lifted tint for blue text and thin lines on near-black
export const INK = '#F2F4F8', DIM = '#9AA1B2', MUTE = '#6A7080';
E.setAccent(BLUE);

// ── Safe zone (YouTube Shorts) ─────────────────────────────────────────
// Essential text inside x 90–990, y 220–1440; nothing essential right of x 880 below y 1000 (the button rail).
export const SAFE = { x0: 90, y0: 220, x1: 990, y1: 1440, railX: 880, railY: 1000 };

// ── Images ─────────────────────────────────────────────────────────────
export const IMG = {};
export async function loadBrand(extra = {}) {
  const load = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => no(new Error('missing ' + src)); i.src = src; });
  const all = { lockW: 'assets/icustomer-lockup-white.svg', lockP: 'assets/icustomer-lockup-primary.svg', markB: 'assets/icustomer-mark-blue.svg', markW: 'assets/icustomer-mark-white.svg', outro0: 'assets/outro-handoff.png', ...extra };
  await Promise.all(Object.entries(all).map(([k, s]) => load(k, s)));
}

// ── Stage and camera ───────────────────────────────────────────────────
export function stage(g, cam = { x: W / 2, y: H / 2, zoom: 1 }) {
  E.bg(g, { cx: W * 0.5, cy: H * 0.30 });
  E.grid(g, { ox: W / 2 - cam.x * cam.zoom, oy: H / 2 - cam.y * cam.zoom, scale: cam.zoom });
  E.glow(g, W * 0.82, H * 0.18, 700, BLUE, 0.05);
}
export const applyCam = (g, c) => g.setTransform(c.zoom, 0, 0, c.zoom, W / 2 - c.x * c.zoom, H / 2 - c.y * c.zoom);

// ── Headlines (the on-screen story lines) ──────────────────────────────
// HEAD = [{ id, lines: ['plain line', [['coloured ', INK, 600], ['part', BLUE_TXT, 600]]], t0, t1 }, …]
// One headline at a time. The first starts at t0 = 0 (already on screen at frame 0: no intro).
// It rises in with a small overshoot and squashes out over the last 0.16 s, so two never overlap.
export const HEADLINE = { x: 100, y: 320, maxW: 860, px: 76, lh: 88 };
const parts = l => typeof l === 'string' ? [[l, INK, 600]] : l;
export function makeHeadlines(HEAD, o = {}) {
  const L = { ...HEADLINE, ...o };
  function draw(g, t) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textBaseline = 'alphabetic';
    if (g.letterSpacing !== undefined) g.letterSpacing = `${-0.02 * L.px}px`;
    for (const h of HEAD) {
      if (t < h.t0 - 0.001 || t >= h.t1) continue;
      const inU = h.t0 <= 0 ? 1 : back(seg(t, h.t0, h.t0 + 0.22), 1.3), outU = seg(t, h.t1 - 0.16, h.t1);
      h.lines.forEach((ln, li) => {
        const y0 = L.y + li * L.lh, sy = 1 - ei(outU), dy = (1 - inU) * 26;
        if (sy <= 0.01) return;
        g.save(); g.globalAlpha = clamp(inU * 1.4); g.translate(0, y0); g.scale(1, sy); g.translate(0, -y0);
        let x = L.x;
        for (const [txt, col, wt] of parts(ln)) { g.font = E.font(L.px, wt); g.fillStyle = col; g.fillText(txt, x, y0 + 64 + dy); x += g.measureText(txt).width; }
        g.restore();
      });
    }
    if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
    g.restore();
  }
  // for readcheck (TEXTS): what is on screen at t, and where
  function texts(t) {
    return HEAD.filter(h => t >= h.t0 && t < h.t1).map(h => ({ id: h.id, text: h.lines.map(l => parts(l).map(p => p[0]).join('')).join(' '), x0: L.x, y0: L.y, x1: L.x + L.maxW, y1: L.y + h.lines.length * L.lh }));
  }
  return { draw, texts };
}

// ── Watermark: white lockup, top left, quiet ───────────────────────────
export function watermark(g, a = 0.6) {
  const w = 210, h = w * 20 / 168;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(IMG.lockW, 90, 128, w, h); g.restore();
}

// ── Hand-off: a light sweep from top to bottom that lands exactly on the outro's first frame ──
// Call last in renderFilm, after everything else is drawn on g. pale/paleEnd: the sweep's start and end (end = story end − ~0.17 s).
function sweep(g, srcA, srcB, p, soft) {
  g.drawImage(srcA, 0, 0); if (p <= 0) return;
  const front = -soft + p * (H + soft * 2);
  const [c, cg] = E.buf('sweep', W, H); cg.drawImage(srcB, 0, 0); cg.globalCompositeOperation = 'destination-in';
  const gr = cg.createLinearGradient(0, front - soft, 0, front); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cg.fillStyle = gr; cg.fillRect(0, 0, W, H); g.drawImage(c, 0, 0);
}
export function handoff(g, t, pale, paleEnd) {
  if (t < pale) return;
  const [cD, gD] = E.buf('handoffD', W, H); gD.setTransform(1, 0, 0, 1, 0, 0); gD.drawImage(g.canvas, 0, 0);
  const p = ss(seg(t, pale, paleEnd));
  const [cE, gE] = E.buf('handoffE', W, H); sweep(gE, cD, IMG.outro0, p, 36);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cE, 0, 0);
  if (p > 0 && p < 1) {                         // a bright band just ahead of the edge, so it reads as light, not a fade
    const front = -36 + p * (H + 72), gb = g.createLinearGradient(0, front, 0, front + 150);
    gb.addColorStop(0, 'rgba(200,214,245,.5)'); gb.addColorStop(0.3, 'rgba(160,185,235,.18)'); gb.addColorStop(1, 'rgba(160,185,235,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gb; g.fillRect(0, front, W, 150);
  }
  g.restore();
}
