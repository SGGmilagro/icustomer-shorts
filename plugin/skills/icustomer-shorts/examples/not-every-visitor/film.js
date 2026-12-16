// film.js — "Not every visitor is human" (iReveal by iCustomer), Dark Tech Keynote, 1080×1920.
import * as E from './engine.js';
import { T, DUR, LAND, GHOST, GHOST_DUR, SIX } from './timeline.js';
import { subtitles } from './subs.js';
const { clamp, lerp, seg, ss, eo, ei, eio, back, mulberry, hash, TAU, rgba, rr, font } = E;
const W = 1080, H = 1920;

// ── Brand ────────────────────────────────────────────────────────────────
export const BLUE = '#2966BC';          // iCustomer blue: the one accent
const BLUE_TXT = '#6E9FE6';             // same hue lifted for text on the dark stage
E.setAccent(BLUE);
const PALE = '#F7F8FB';                 // the outro's first-frame daylight
const IMG = {};
export async function loadImages() {
  const load = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = no; i.src = src; });
  await Promise.all([
    load('lockW', 'assets/icustomer-lockup-white.svg'), load('lockP', 'assets/icustomer-lockup-primary.svg'),
    load('markB', 'assets/icustomer-mark-blue.svg'), load('markW', 'assets/icustomer-mark-white.svg'),
    load('outro0', 'assets/outro-handoff.png'),   // the supplied outro's first frame (left-edge strip patched from its frame 3)
  ]);
}

// ── Layout (essential text: x 90–990, y 220–1440; x ≤ 880 below y 1000) ──
const HX = 100, HY = 320, HMAXW = 860, HPX = 76, HLH = 88;          // headline slot
const CARD = { x: 100, y: 660, w: 780, h: 700 };                     // the hero card
const BAR_H = 96;                                                    // title bar
const ROWS = [0, 1, 2].map(k => ({ x: 124, y: 780 + k * 124, w: 732, h: 108 }));
const BASE = 1320, STEP = 22, BX0 = 149, BW = 70, BG = 32;           // analytics bars
const CHIP = 34, CHIP_GAP = 8, CHIP_X0 = 252;

// ── Time helpers ─────────────────────────────────────────────────────────
const frozen = t => (t >= T.freeze && t < T.light) ? T.freeze : t;   // the freeze: motion time stops
const bez = (a, c, b, u) => [lerp(lerp(a[0], c[0], u), lerp(c[0], b[0], u), u), lerp(lerp(a[1], c[1], u), lerp(c[1], b[1], u), u)];

// ── Data, generated once by rule (deterministic) ─────────────────────────
const rnd = mulberry(7);
const BAR0 = [3, 5, 4, 6, 5, 7, 4];
const LAND_BAR = LAND.map((_, i) => [1, 4, 2, 6, 0, 3, 5, 2, 4, 1, 6, 3][i]);
// Bar segments: every step in every bar is one visitor; type p (person) or c (company).
const SEGS = [];
for (let b = 0; b < 7; b++) {
  const n = BAR0[b] + LAND_BAR.filter(x => x === b).length;
  for (let s = 0; s < n; s++) SEGS.push({ b, s, type: hash(b * 31 + s * 7 + 3) < 0.56 ? 'p' : 'c' });
}
const landTimeOf = (b, s) => {            // when segment s of bar b appeared (−1 = already there)
  if (s < BAR0[b]) return -1;
  const k = s - BAR0[b]; let seen = 0;
  for (let i = 0; i < LAND.length; i++) if (LAND_BAR[i] === b) { if (seen === k) return LAND[i]; seen++; }
  return -1;
};
SEGS.forEach(g => { g.land = landTimeOf(g.b, g.s); });
// AI visitors: the frozen ghost plus the ones nobody saw, revealed by the light.
const GH_LAST = GHOST[GHOST.length - 1];
const ghostX = u => lerp(40, 940, u);
const AI_HIDDEN = [[190, 1050], [330, 1100], [590, 1040], [700, 1095], [805, 1060], [260, 1120], [655, 1125], [480, 1070], [800, 1120]];
const AIS = [{ x: ghostX((T.freeze - GH_LAST.t) / GHOST_DUR), y: GH_LAST.y, frozen: true }, ...AI_HIDDEN.map(([x, y]) => ({ x, y }))];
// Assign flights: each visitor flies into its row, all of a row landing on its beat in a short cascade.
const FL = [];
{
  const byType = { p: [], c: [] };
  SEGS.forEach(g => byType[g.type].push(g));
  const add = (list, row, srcOf, kind) => list.forEach((g, j) => {
    const land = T.row[row] + j * Math.min(0.025, 0.5 / list.length);
    FL.push({ kind, row, slot: j, src: srcOf(g), land, dur: 0.55, g });
  });
  const segPos = g => [BX0 + g.b * (BW + BG) + BW / 2, BASE - g.s * STEP - STEP / 2];
  // fly from the top of each bar first (reverse stack order), so bars shrink from the top
  const ord = l => l.slice().sort((a, b) => (b.s - a.s) || (a.b - b.b));
  add(ord(byType.p), 0, segPos, 'p');
  add(ord(byType.c), 1, segPos, 'c');
  add(AIS, 2, a => [a.x, a.y], 'a');
}
// Idle trickle after the rows are lit: a few more visitors arrive.
const TRICKLE = [];
{
  const kinds = ['p', 'a', 'c', 'p', 'a', 'c'], count = { p: FL.filter(f => f.kind === 'p').length, c: FL.filter(f => f.kind === 'c').length, a: AIS.length };
  for (let i = 0; i < kinds.length; i++) {
    const k = kinds[i], row = { p: 0, c: 1, a: 2 }[k];
    TRICKLE.push({ kind: k, row, slot: count[k]++, land: 12.75 + i * 0.36, dur: 0.5, src: [30, ROWS[row].y + ROWS[row].h / 2] });
  }
}
const slotPos = (row, slot) => {
  const R = ROWS[row], col = slot % 14, line = Math.floor(slot / 14);
  return [CHIP_X0 + CHIP / 2 + col * (CHIP + CHIP_GAP), R.y + 33 + line * 42];
};

// ── Glyphs ───────────────────────────────────────────────────────────────
function cursorPath(x, y, s) {              // an original pointer arrow, tip at (x, y)
  const p = new Path2D(), k = s / 40;
  p.moveTo(x, y); p.lineTo(x, y + 34 * k); p.lineTo(x + 8.5 * k, y + 26 * k); p.lineTo(x + 14 * k, y + 38 * k);
  p.lineTo(x + 20 * k, y + 35.5 * k); p.lineTo(x + 14.5 * k, y + 24 * k); p.lineTo(x + 25 * k, y + 24 * k); p.closePath();
  return p;
}
function drawCursor(g, x, y, s = 42, o = {}) {
  const { alpha = 1, sy = 1, sx = 1 } = o; if (alpha <= 0) return;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(sx, sy);
  const p = cursorPath(0, 0, s);
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  g.fillStyle = '#F2F4F8'; g.fill(p); g.shadowColor = 'transparent';
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(10,11,15,.9)'; g.stroke(p);
  g.restore();
}
function ghostGlyph(g, x, y, r, a = 1) {    // an AI visitor nobody sees: dashed outline, no fill, no trail
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.setLineDash([5, 6]); g.lineWidth = 2; g.strokeStyle = 'rgba(220,226,240,.55)';
  g.stroke(E.sparklePath(x, y, r, 0.3)); g.restore();
}
function aiGlyph(g, x, y, r, o = {}) {      // an AI visitor revealed: the accent
  const { alpha = 1, glowR = 18 } = o;
  E.litShape(g, E.sparklePath(x, y, r, 0.3), { accent: true, glowR, alpha, bbox: [x - r, y - r, r * 2, r * 2] });
}
function personChip(g, x, y, s, a = 1, lit = 1) {
  g.save(); g.globalAlpha *= a;
  const c = E.mix('#5C6272', '#F2F4F8', lit);
  g.fillStyle = c; g.beginPath(); g.arc(x, y - s * 0.16, s * 0.2, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(x, y + s * 0.3, s * 0.34, s * 0.22, 0, Math.PI, 0); g.fill();
  g.restore();
}
function companyChip(g, x, y, s, a = 1, lit = 1) {
  g.save(); g.globalAlpha *= a;
  const c = E.mix('#4A505E', '#AEB6C6', lit);
  g.fillStyle = c; rr(g, x - s * 0.3, y - s * 0.36, s * 0.6, s * 0.72, s * 0.06); g.fill();
  g.fillStyle = 'rgba(10,11,15,.85)';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(x - s * 0.18 + j * s * 0.22, y - s * 0.24 + i * s * 0.2, s * 0.12, s * 0.1);
  g.restore();
}
function chip(g, kind, x, y, s, o = {}) {
  const { alpha = 1, lit = 1 } = o;
  if (kind === 'p') personChip(g, x, y, s, alpha, lit);
  else if (kind === 'c') companyChip(g, x, y, s, alpha, lit);
  else aiGlyph(g, x, y, s * 0.5, { alpha, glowR: 10 + 10 * lit });
}

// ── Stage ────────────────────────────────────────────────────────────────
function stage(g, cam) {
  E.bg(g, { cx: W * 0.5, cy: H * 0.30, lift: 1, cool: 1 });
  const s = cam.zoom;
  E.grid(g, { ox: W / 2 - cam.x * s, oy: H / 2 - cam.y * s, scale: s, alpha: 1 });
  E.glow(g, W * 0.82, H * 0.18, 700, BLUE, 0.05);
}
function camAt(t) {
  // locked push (shot 1–2), push through the freeze, pull back for the rows
  let zoom = 1, cx = 490, cy = 1070;          // content lifted 100 px to make room for the subtitles
  if (t < T.freeze) zoom = lerp(1.0, 1.035, eio(seg(t, 0, T.freeze)));
  else if (t < T.light) { const u = eo(seg(t, T.freeze, T.light)); zoom = lerp(1.035, 1.055, u); cx = lerp(490, 470, u); cy = lerp(1070, 1050, u); }
  else { const u = eio(seg(t, T.light + 1.2, T.row[2] + 0.9)); zoom = lerp(1.055, 1.0, u); cx = lerp(470, 490, u); cy = lerp(1050, 1070, u); }
  return { x: cx, y: cy, zoom };
}
const applyCam = (g, c) => { g.setTransform(c.zoom, 0, 0, c.zoom, W / 2 - c.x * c.zoom, H / 2 - c.y * c.zoom); };

// ── The card ─────────────────────────────────────────────────────────────
function cardHeight(t) {
  const u = back(seg(t, T.shrink, T.shrink + 0.35), 1.3);
  return lerp(CARD.h, ROWS[2].y + ROWS[2].h + 24 - CARD.y, u);
}
function cardShell(g, t, title) {
  const h = cardHeight(t);
  E.panel(g, CARD.x, CARD.y, CARD.w, h, { r: 26, fill: E.PAL.surf, shadow: 1.2 });
  g.save(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(CARD.x, CARD.y + BAR_H + 0.5); g.lineTo(CARD.x + CARD.w, CARD.y + BAR_H + 0.5); g.stroke(); g.restore();
  title(g);
}
function monoTitle(text, a = 1) {
  return g => {
    g.save(); g.globalAlpha *= a;
    // a small globe glyph, then the label
    const gx = CARD.x + 44, gy = CARD.y + BAR_H / 2;
    g.strokeStyle = 'rgba(200,206,220,.6)'; g.lineWidth = 2;
    g.beginPath(); g.arc(gx, gy, 13, 0, TAU); g.stroke();
    g.beginPath(); g.ellipse(gx, gy, 5.5, 13, 0, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(gx - 13, gy); g.lineTo(gx + 13, gy); g.stroke();
    g.font = font(34, 400, 'mono'); g.fillStyle = E.PAL.dim; g.textBaseline = 'middle';
    g.fillText(text, gx + 30, gy + 1);
    g.restore();
  };
}
function irevealTitle(g) {
  const mx = CARD.x + 30, my = CARD.y + BAR_H / 2, mh = 30, mw = mh * 39 / 19;
  g.drawImage(IMG.markB, mx, my - mh / 2 - 2, mw, mh);
  g.save(); g.textBaseline = 'middle'; g.font = font(46, 600);
  if (g.letterSpacing !== undefined) g.letterSpacing = '-0.9px';
  g.fillStyle = E.PAL.text; g.fillText('iReveal', mx + mw + 18, my + 1);
  const w = g.measureText('iReveal ').width;
  g.font = font(46, 500); g.fillStyle = '#9AA1B2'; g.fillText('by iCustomer', mx + mw + 18 + w, my + 1);
  if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  g.restore();
}

// Shot 1 content: a procedural website.
function siteContent(g, t, sq) {           // sq: 1 = full, 0 = squashed into the title bar
  if (sq <= 0) return;
  const top = CARD.y + BAR_H;
  g.save(); g.beginPath(); g.rect(CARD.x, top, CARD.w, CARD.h - BAR_H); g.clip();
  g.translate(0, top); g.scale(1, sq); g.translate(0, -top);
  const x0 = CARD.x + 36, w = CARD.w - 72;
  // hero
  const gr = g.createLinearGradient(x0, top + 30, x0 + w, top + 300);
  gr.addColorStop(0, '#1B2130'); gr.addColorStop(1, '#141822');
  g.fillStyle = gr; rr(g, x0, top + 30, w, 280, 18); g.fill();
  E.glow(g, x0 + w * 0.72, top + 150, 220, BLUE, 0.10);
  g.fillStyle = 'rgba(232,234,240,.55)'; rr(g, x0 + 36, top + 92, 330, 26, 13); g.fill();
  g.fillStyle = 'rgba(232,234,240,.28)'; rr(g, x0 + 36, top + 138, 260, 18, 9); g.fill(); rr(g, x0 + 36, top + 168, 220, 18, 9); g.fill();
  g.fillStyle = 'rgba(232,234,240,.85)'; rr(g, x0 + 36, top + 224, 150, 46, 23); g.fill();
  // tiles
  for (let i = 0; i < 3; i++) {
    const tx = x0 + i * (w / 3) + (i ? 8 : 0), tw = w / 3 - 8 - (i ? 8 : 0) + (i === 2 ? 8 : 0);
    E.panel(g, tx, top + 336, tw, 190, { r: 14, fill: E.PAL.surf2, shadow: 0.4 });
    g.fillStyle = 'rgba(232,234,240,.22)'; rr(g, tx + 20, top + 470, tw * 0.6, 14, 7); g.fill();
    g.fillStyle = 'rgba(232,234,240,.12)'; rr(g, tx + 20, top + 360, tw - 40, 90, 10); g.fill();
  }
  // text lines
  for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(232,234,240,.14)'; rr(g, x0, top + 552 + i * 26, w * (i ? 0.55 : 0.8), 12, 6); g.fill(); }
  g.restore();
}
// Cursors wandering the site (shot 1). Three are already there at frame 0.
const SITE_CUR = [
  { t0: -1, cx: 300, cy: 900, ax: 90, ay: 60, f: 0.55, ph: 0.3 },
  { t0: -1, cx: 650, cy: 1180, ax: 70, ay: 50, f: 0.48, ph: 2.1 },
  { t0: -1, cx: 420, cy: 1240, ax: 110, ay: 40, f: 0.62, ph: 4.0 },
  { t0: 0.75, cx: 720, cy: 860, ax: 60, ay: 70, f: 0.5, ph: 1.2, from: [960, 700] },
  { t0: 2.10, cx: 230, cy: 1100, ax: 50, ay: 60, f: 0.58, ph: 5.1, from: [20, 1300] },
];
function siteCursorPos(c, t) {
  const p = [c.cx + c.ax * Math.sin(c.f * t * TAU * 0.35 + c.ph) + 30 * Math.sin(t * 1.7 + c.ph * 2),
             c.cy + c.ay * Math.sin(c.f * t * TAU * 0.27 + c.ph * 1.3) + 20 * Math.cos(t * 1.3 + c.ph)];
  if (c.t0 >= 0) { const u = seg(t, c.t0, c.t0 + 0.5); const q = back(u, 1.3); return [lerp(c.from[0], p[0], q), lerp(c.from[1], p[1], q)]; }
  return p;
}
function siteCursors(g, t) {
  const out = clamp(1 - seg(t, T.h2 - 0.12, T.h2 + 0.02));   // CRT-off squash as the page folds
  if (out <= 0) return;
  for (const c of SITE_CUR) {
    if (c.t0 >= 0 && t < c.t0) continue;
    const pts = []; for (let k = 8; k >= 0; k--) { const tt = t - k * 0.03; if (c.t0 < 0 || tt >= c.t0) pts.push(siteCursorPos(c, tt)); }
    if (pts.length > 1) E.trail(g, pts, { color: '#C9D2E6', width: 3, alpha: 0.35 * out });
    const [x, y] = pts[pts.length - 1];
    drawCursor(g, x, y, 42, { sy: lerp(0.05, 1, ei(out)) * 1, sx: lerp(1.6, 1, out) });
  }
}
// The odd visitor in shot 1: grid-snapped, straight, no trail. Exits through the fold.
const AI_PATH = [[940, 880], [640, 880], [640, 1072], [400, 1072], [400, 832], [880, 832], [1060, 832]];
function aiPathPos(t) {
  const t0 = 1.45, segDur = 0.42, rest = 0.1;
  if (t < t0) return null;
  const k = Math.floor((t - t0) / (segDur + rest)); if (k >= AI_PATH.length - 1) return null;
  const u = clamp(((t - t0) - k * (segDur + rest)) / segDur);
  const a = AI_PATH[k], b = AI_PATH[k + 1], q = back(u, 1.2);
  return [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
}

// Shot 2: analytics bars.
function barCount(b, t) {
  let n = BAR0[b];
  LAND.forEach((lt, i) => { if (LAND_BAR[i] === b && t >= lt) n++; });
  return n;
}
function analytics(g, t, sq) {
  if (sq <= 0) return;
  const top = CARD.y + BAR_H;
  g.save(); g.beginPath(); g.rect(CARD.x, top, CARD.w, CARD.h - BAR_H); g.clip();
  g.translate(0, top); g.scale(1, sq); g.translate(0, -top);
  // baseline + faint guide lines
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
  for (let i = 1; i <= 3; i++) { g.beginPath(); g.moveTo(CARD.x + 30, BASE - i * 66 + 0.5); g.lineTo(CARD.x + CARD.w - 30, BASE - i * 66 + 0.5); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(CARD.x + 30, BASE + 0.5); g.lineTo(CARD.x + CARD.w - 30, BASE + 0.5); g.stroke();
  for (let b = 0; b < 7; b++) {
    const n = barCount(b, t);
    // bounce on the newest step
    let bump = 0; LAND.forEach((lt, i) => { if (LAND_BAR[i] === b && t >= lt && t < lt + 0.3) bump = Math.sin(seg(t, lt, lt + 0.3) * Math.PI) * 6; });
    const h = n * STEP + bump, x = BX0 + b * (BW + BG);
    const gr = g.createLinearGradient(0, BASE - h, 0, BASE);
    gr.addColorStop(0, '#9AA3B8'); gr.addColorStop(1, '#4A5266');
    g.fillStyle = gr; rr(g, x, BASE - h, BW, h, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 8, BASE - h + 1, BW - 16, 1.5);
  }
  g.restore();
}
function landingCursors(g, t) {
  const tm = frozen(t);
  LAND.forEach((lt, i) => {
    const b = LAND_BAR[i], start = lt - 0.62;
    if (tm < start || tm > lt + 0.12) return;
    const bx = BX0 + b * (BW + BG) + BW / 2, by = BASE - (barCount(b, lt - 0.001)) * STEP;
    const sx = 180 + hash(i * 13.1) * 600, sy = 790 + hash(i * 7.7) * 40;
    const ctrl = [lerp(sx, bx, 0.3) - 80, Math.min(sy, by) - 60];
    const u = seg(tm, start + 0.1, lt);
    const pop = back(seg(tm, start, start + 0.15), 1.4);
    const pts = []; for (let k = 7; k >= 0; k--) { const uu = seg(tm - k * 0.025, start + 0.1, lt); pts.push(bez([sx, sy], ctrl, [bx - 6, by - 40], eio(uu))); }
    if (u > 0 && u < 1) E.trail(g, pts, { color: '#C9D2E6', width: 3, alpha: 0.4 });
    const [x, y] = pts[pts.length - 1];
    const off = seg(tm, lt, lt + 0.12);                      // squash into the bar
    drawCursor(g, x, y + off * 30, 40 * pop, { sy: lerp(1, 0.08, ei(off)), sx: lerp(1, 1.5, off), alpha: pop });
  });
}
function ghosts(g, t, a = 1) {
  const tm = frozen(t);
  for (const gh of GHOST) {
    const u = (tm - gh.t) / GHOST_DUR; if (u < 0 || u > 1) continue;
    ghostGlyph(g, ghostX(u), gh.y + Math.sin(u * 6) * 3, 26, a);
  }
}

// Shot 4–6: iReveal rows.
const ICONS = ['p', 'c', 'a'];
function rowLit(k, t) { return ss(seg(t, T.row[k] - 0.08, T.row[k] + 0.18)); }
function rows(g, t, revealed) {
  for (let k = 0; k < 3; k++) {
    const R = ROWS[k], lit = revealed ? rowLit(k, t) : 0;
    const pop = back(seg(t, T.row[k] - 0.34, T.row[k] - 0.1), 1.3);   // the row opens from its icon a beat early
    if (pop <= 0) continue;
    g.save(); g.translate(R.x + 64, R.y + R.h / 2); g.scale(lerp(0.12, 1, pop), lerp(0.4, 1, Math.min(1, pop * 1.6))); g.translate(-(R.x + 64), -(R.y + R.h / 2));
    const fill = k === 2 ? E.mix('#12151C', '#122038', lit) : E.mix('#12151C', '#1A1E28', lit);
    E.panel(g, R.x, R.y, R.w, R.h, { r: 18, fill, shadow: 0.5, stroke: k === 2 ? rgba(BLUE, 0.15 + 0.45 * lit) : `rgba(255,255,255,${0.06 + 0.06 * lit})` });
    if (k === 2 && lit > 0) E.glow(g, R.x + 70, R.y + R.h / 2, 160, BLUE, 0.22 * lit);
    // icon badge
    const ix = R.x + 64, iy = R.y + R.h / 2;
    g.save(); g.beginPath(); g.arc(ix, iy, 38, 0, TAU);
    g.fillStyle = k === 2 ? E.mix('#1A1E28', '#1B3460', lit) : E.mix('#1A1E28', '#262B38', lit); g.fill();
    g.strokeStyle = k === 2 ? rgba(BLUE, 0.3 + 0.6 * lit) : `rgba(255,255,255,${0.08 + 0.12 * lit})`; g.lineWidth = 1.5; g.stroke(); g.restore();
    chip(g, ICONS[k], ix, iy, 46 * (1 + 0.12 * Math.sin(seg(t, T.row[k], T.row[k] + 0.25) * Math.PI)), { lit: 0.25 + 0.75 * lit });
    // divider between icon and lane
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(R.x + 120, R.y + 18, 1, R.h - 36);
    g.restore();
  }
}
function flightPos(f, t) {
  const [dx, dy] = slotPos(f.row, f.slot), [sx, sy] = f.src;
  const u = seg(t, f.land - f.dur, f.land);
  const side = f.kind === 'a' ? 1 : -1;
  const mx = (sx + dx) / 2, my = (sy + dy) / 2, len = Math.hypot(dx - sx, dy - sy);
  const nx = -(dy - sy) / (len || 1), ny = (dx - sx) / (len || 1);
  const c = [mx + nx * len * 0.28 * side, my + ny * len * 0.28 * side];
  const q = back(u, 1.25);
  return { p: bez([sx, sy], c, [dx, dy], clamp(q, 0, 1.08)), u, q, c, s: [sx, sy], d: [dx, dy] };
}
function revealLayer(g, t) {
  // what the light shows: the iReveal card, the bars as visitors, the hidden AI
  cardShell(g, t, irevealTitle);
  rows(g, t, true);
  // bar segments that have not left yet
  for (const f of FL) {
    if (f.kind === 'a') continue;
    if (t >= f.land - f.dur) continue;
    const x = BX0 + f.g.b * (BW + BG), y = BASE - (f.g.s + 1) * STEP;
    const c = f.kind === 'p' ? '#D9DEE8' : '#8E97AA';
    g.fillStyle = c; rr(g, x + 2, y + 3, BW - 4, STEP - 6, 5); g.fill();
  }
  // bar baseline retracts once empty
  const lastBar = Math.max(...FL.filter(f => f.kind !== 'a').map(f => f.land - f.dur));
  const bl = 1 - eo(seg(t, lastBar, lastBar + 0.35));
  if (bl > 0) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(CARD.x + 30, BASE + 0.5); g.lineTo(CARD.x + 30 + (CARD.w - 60) * bl, BASE + 0.5); g.stroke(); }
  // AI visitors waiting
  for (const f of FL) if (f.kind === 'a' && t < f.land - f.dur) aiGlyph(g, f.src[0], f.src[1], 22, { glowR: 16 });
  // flights and landed chips
  for (const f of [...FL, ...TRICKLE]) {
    if (t < f.land - f.dur) continue;
    const fp = flightPos(f, t);
    if (fp.u < 1) {
      const pts = []; for (let k = 10; k >= 0; k--) { const uu = seg(t - k * 0.022, f.land - f.dur, f.land); pts.push(bez(fp.s, fp.c, fp.d, clamp(back(uu, 1.25), 0, 1.08))); }
      const col = f.kind === 'a' ? BLUE : f.kind === 'p' ? '#E8EAF0' : '#8E97AA';
      E.trail(g, pts, { color: col, width: f.kind === 'a' ? 5 : 3.5, alpha: 0.8 });
    }
    const s = lerp(f.kind === 'a' ? 44 : 26, CHIP, eo(fp.u));
    const squash = fp.u >= 1 ? 1 + 0.18 * Math.sin(seg(t, f.land, f.land + 0.12) * Math.PI) : 1;
    chip(g, f.kind, fp.p[0], fp.p[1], s * squash, { lit: rowLit(f.row, t) * 0.6 + 0.4 });
  }
}
function darkLayer(g, t) {
  // what the analytics card looks like (before the light)
  const tm = frozen(t);
  const fold = seg(t, T.h2 - 0.12, T.h2 + 0.06), unfold = back(seg(t, T.h2 + 0.06, T.h2 + 0.32), 1.25);
  const titleA = t < T.h2 ? 1 - fold : unfold;
  cardShell(g, t, monoTitle(t < T.h2 ? 'yoursite.com' : 'analytics', titleA));
  siteContent(g, tm, 1 - ei(fold));
  analytics(g, tm, t < T.h2 ? 0 : unfold);
  if (t < T.h2 + 0.1) siteCursors(g, tm);
  landingCursors(g, t);
  const ap = aiPathPos(tm); if (ap) ghostGlyph(g, ap[0], ap[1], 26, 1);
  ghosts(g, t);
}

// ── Headlines (the captions): one slot, one line of thought at a time ────
const HEAD = [
  { id: 'h1', text: 'Not every visitor is human.', t0: 0, t1: T.h2 },
  { id: 'h2', text: 'AI leaves no trail in your analytics.', t0: T.h2, t1: T.light + 0.05 },
  { id: 'h3', words: [['People.', '#F2F4F8'], ['Companies.', '#AEB6C6'], ['AI.', BLUE_TXT]], t0: T.row[0] - 0.05, t1: T.pale + 0.4 },
];
function layoutWords(g, words, px) {
  g.font = font(px, 600); const sp = g.measureText(' ').width;
  const out = []; let x = 0, line = 0;
  for (const [w, c] of words) {
    const ww = g.measureText(w).width;
    if (x > 0 && x + ww > HMAXW) { x = 0; line++; }
    out.push({ w, c, x, line, ww }); x += ww + sp;
  }
  return out;
}
function headline(g, t) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textBaseline = 'alphabetic';
  if (g.letterSpacing !== undefined) g.letterSpacing = `${-0.02 * HPX}px`;
  for (const h of HEAD) {
    if (t < h.t0 - 0.001) continue;
    const words = h.words || h.text.split(' ').map(w => [w, '#F2F4F8']);
    const L = layoutWords(g, words, HPX);
    if (t >= h.t1) continue;
    const outU = seg(t, h.t1 - 0.16, h.t1);                     // retract: squash up into a line
    const inU = h.t0 <= 0 ? 1 : back(seg(t, h.t0, h.t0 + 0.22), 1.3);
    L.forEach((wd, i) => {
      let a = 1, dy = 0, sy = 1;
      if (h.words) { const tw = T.row[i]; const u = back(seg(t, tw - 0.06, tw + 0.16), 1.3); a = clamp(seg(t, tw - 0.06, tw + 0.06)); dy = (1 - u) * 26; }
      else { a = clamp(inU * 1.4); dy = (1 - inU) * 26; }
      sy = 1 - ei(outU);
      if (a <= 0 || sy <= 0.01) return;
      const bx = HX + wd.x, by = HY + 64 + wd.line * HLH + dy;
      g.save(); g.globalAlpha = a; g.translate(bx, HY + wd.line * HLH); g.scale(1, sy); g.translate(-bx, -(HY + wd.line * HLH));
      g.font = font(HPX, 600); g.fillStyle = wd.c;
      if (wd.c === BLUE_TXT) { g.shadowColor = rgba(BLUE, 0.8); g.shadowBlur = 24; }
      g.fillText(wd.w, bx, by); g.restore();
    });
  }
  if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  g.restore();
}
export function TEXTS(t) {
  const out = [];
  const g = document.createElement('canvas').getContext('2d');
  for (const h of HEAD) {
    if (t < h.t0 || t >= h.t1) continue;
    if (h.words && t < T.row[0] + 0.06) continue;
    const words = h.words || h.text.split(' ').map(w => [w, '']);
    const L = layoutWords(g, words, HPX), lines = Math.max(...L.map(l => l.line)) + 1;
    const wmax = Math.max(...L.map(l => l.x + l.ww));
    out.push({ id: h.id, text: h.words ? 'People. Companies. AI.' : h.text, x0: HX, y0: HY, x1: HX + wmax, y1: HY + lines * HLH });
  }
  if (t >= T.lightEnd - 0.4 && t < T.pale) out.push({ id: 'title', text: 'iReveal by iCustomer', x0: 130, y0: 615, x1: 560, y1: 685 });
  return out;
}

// ── Watermark, light sweeps ──────────────────────────────────────────────
function watermark(g, a = 0.6) {
  if (!IMG.lockW || a <= 0) return;
  const w = 210, h = w * 20 / 168;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(IMG.lockW, 90, 128, w, h); g.restore();
}
function lightSweep(g, srcA, srcB, x, y, w, h, p, o = {}) {
  // draw srcA, then srcB where the light has passed (top → bottom), with a soft glint at the front
  const { soft = 220, glint = 0.18 } = o;
  g.drawImage(srcA, x, y, w, h, x, y, w, h);
  if (p <= 0) return;
  const front = y - soft + p * (h + soft * 2);
  const [c, cg] = E.buf('sweep', W, H);
  cg.drawImage(srcB, 0, 0);
  cg.globalCompositeOperation = 'destination-in';
  const gr = cg.createLinearGradient(0, front - soft, 0, front);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cg.fillStyle = gr; cg.fillRect(0, 0, W, H);
  g.drawImage(c, x, y, w, h, x, y, w, h);
  if (glint > 0 && p < 1) {
    const [c2, g2] = E.buf('sweep2', W, H);
    g2.drawImage(srcB, 0, 0); g2.globalCompositeOperation = 'source-in';
    const gg = g2.createLinearGradient(0, front - soft * 0.9, 0, front + 30);
    gg.addColorStop(0, 'rgba(235,240,255,0)'); gg.addColorStop(0.75, `rgba(235,240,255,${glint})`); gg.addColorStop(1, 'rgba(235,240,255,0)');
    g2.fillStyle = gg; g2.fillRect(0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(c2, x, y, w, h, x, y, w, h); g.restore();
  }
}
function paleStage(g) {                     // land exactly on the outro's first frame
  g.drawImage(IMG.outro0, 0, 0, W, H);
}

// ── Frame ────────────────────────────────────────────────────────────────
export { DUR };
export function renderFilm(g, t, o = {}) {
  const cam = camAt(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // dark scene
  const [cA, gA] = E.buf('A', W, H), [cB, gB] = E.buf('B', W, H);
  stage(gA, cam); applyCam(gA, cam); darkLayer(gA, t);
  let scene;
  if (t >= T.light) {
    stage(gB, cam); applyCam(gB, cam); revealLayer(gB, t);
    const p = ss(seg(t, T.light, T.lightEnd));
    const [cC, gC] = E.buf('C', W, H);
    lightSweep(gC, cA, cB, 0, 0, W, H, p);
    scene = cC;
  } else scene = cA;
  g.drawImage(scene, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  E.vignette(g, 0.5);
  if (!o.nohead) headline(g, o.headAt ?? t);
  subtitles(g, t, BLUE);
  watermark(g);
  // hand-off: the stage turns into the outro's daylight
  if (t >= T.pale) {
    const [cD, gD] = E.buf('D', W, H); gD.drawImage(g.canvas, 0, 0);
    const [cP, gP] = E.buf('P', W, H); paleStage(gP);
    const p = ss(seg(t, T.pale, T.paleEnd));
    const [cE, gE] = E.buf('E', W, H);
    lightSweep(gE, cD, cP, 0, 0, W, H, p, { soft: 36, glint: 0 });
    g.drawImage(cE, 0, 0);
    // the light's leading edge: a soft white band riding the front
    if (p > 0 && p < 1) {
      const front = -36 + p * (H + 72), gb = g.createLinearGradient(0, front, 0, front + 150);
      gb.addColorStop(0, 'rgba(200,214,245,.5)'); gb.addColorStop(0.3, 'rgba(160,185,235,.18)'); gb.addColorStop(1, 'rgba(160,185,235,0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gb; g.fillRect(0, front, W, 150); g.restore();
    }
  }
}
// Cover: the hook over the frozen analytics, the light just starting to show what is there.
export function renderCover(g) {
  // the hook over the payoff: every visitor sorted, AI lit in the accent
  const t = 13.9, cam = camAt(t);
  const [cB, gB] = E.buf('B', W, H);
  stage(gB, cam); applyCam(gB, cam); revealLayer(gB, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cB, 0, 0); E.vignette(g, 0.5);
  headline(g, 0.5); watermark(g, 0.75);
}
// ── Events for the mixer ─────────────────────────────────────────────────
export function buildEvents() {
  const ev = [];
  SITE_CUR.forEach((c, i) => { if (c.t0 >= 0) ev.push({ t: c.t0 + 0.45, type: 'cursor_in', pan: (c.from[0] - 540) / 540 }); });
  [1.2, 2.0, 2.7].forEach(t => ev.push({ t, type: 'click', pan: -0.2 }));
  for (let k = 0; k < AI_PATH.length - 1; k++) ev.push({ t: 1.45 + k * 0.52, type: 'ai_step', pan: (AI_PATH[k + 1][0] - 540) / 540 });
  ev.push({ t: T.h2 - 0.1, type: 'fold' });
  LAND.forEach((t, i) => ev.push({ t, type: 'bar_tick', bar: LAND_BAR[i], pan: (BX0 + LAND_BAR[i] * (BW + BG) - 490) / 490 }));
  GHOST.forEach(gh => ev.push({ t: gh.t + 0.15, type: 'ghost', dur: GHOST_DUR, pan: 0 }));
  ev.push({ t: T.freeze, type: 'freeze' });
  ev.push({ t: T.light, type: 'light', dur: T.lightEnd - T.light });
  for (let k = 0; k < 3; k++) ev.push({ t: T.row[k], type: 'row', row: k });
  [...FL, ...TRICKLE].forEach(f => ev.push({ t: f.land, type: 'land', kind: f.kind, row: f.row }));
  ev.push({ t: T.shrink, type: 'tuck' });
  ev.push({ t: T.pale - 0.1, type: 'pale', dur: T.paleEnd - T.pale });
  return ev.sort((a, b) => a.t - b.t);
}
