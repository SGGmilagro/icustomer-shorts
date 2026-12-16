// film.js — "Your budget trains their model" (Growth Brain by iCustomer), Dark Tech Keynote, 1080×1920.
import * as E from './engine.js';
import { T, DUR, COIN_EVERY, COIN_FLY, COIN_T0, SIX } from './timeline.js';
import { subtitles } from './subs.js';
const { clamp, lerp, seg, ss, eo, ei, eio, back, hash, TAU, rgba, rr, font } = E;
const W = 1080, H = 1920;

export const BLUE = '#2966BC';
const BLUE_TXT = '#6E9FE6';
const GOLD = '#D9A84E', GOLD_HI = '#F2D38E', GOLD_LO = '#8A6326';   // problem colour: only while the problem exists
E.setAccent(BLUE);
const IMG = {};
export async function loadImages() {
  const load = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = no; i.src = src; });
  await Promise.all([load('lockW', 'assets/icustomer-lockup-white.svg'), load('markB', 'assets/icustomer-mark-blue.svg'), load('outro0', 'assets/outro-handoff.png')]);
}

// ── Layout ───────────────────────────────────────────────────────────────
const HX = 100, HY = 320, HMAXW = 860, HPX = 76, HLH = 88;
const BOX = { x: 260, y: 860, w: 460, h: 350, depth: 50 };          // front face; top face recedes upward
const BOXC = [BOX.x + BOX.w / 2, BOX.y + BOX.h / 2];
const SLOT = [BOXC[0], BOX.y - BOX.depth / 2];
const C = [490, 1040], R = 290;                                      // the loop
const STEPS = ['Understand', 'Decide', 'Activate', 'Prove'];
const ANG = [225, 315, 45, 135].map(a => a * Math.PI / 180);          // diamond, clockwise from top-left
const node = k => [C[0] + R * Math.cos(ANG[k]), C[1] + R * Math.sin(ANG[k])];
const bez = (a, c, b, u) => [lerp(lerp(a[0], c[0], u), lerp(c[0], b[0], u), u), lerp(lerp(a[1], c[1], u), lerp(c[1], b[1], u), u)];
const frozen = t => (t >= T.freeze && t < T.thaw) ? T.freeze : t;

// ── The stream ───────────────────────────────────────────────────────────
const COINS = [];
for (let i = 0, t0 = COIN_T0; t0 < T.freeze; i++, t0 = COIN_T0 + i * COIN_EVERY) {
  const j = hash(i * 3.7), k = hash(i * 9.1);
  const side = i % 2 ? 1 : -1;      // two streams, pouring in from both sides
  COINS.push({ i, t0, src: [SLOT[0] + side * (330 + j * 150), 1640 + k * 160], ctrl: [SLOT[0] + side * (300 + j * 70), 540 + k * 70], dst: [SLOT[0] + side * (8 + hash(i * 5.3) * 50), SLOT[1] + 6], spin: hash(i * 1.9) * TAU, dur: COIN_FLY * (0.9 + 0.2 * k) });
}
const coinPos = (c, t) => { const u = (t - c.t0) / c.dur; return { u, p: bez(c.src, c.ctrl, c.dst, eio(clamp(u)) * 0.15 + clamp(u) * 0.85) }; };
// coins caught in the air by the freeze: these are the ones that gather into the ID
const CAUGHT = COINS.filter(c => { const u = (T.freeze - c.t0) / c.dur; return u > 0.02 && u < 0.98; })
  .map((c, j, all) => ({ c, from: coinPos(c, T.freeze).p, land: T.idLock - 0.05 - (all.length - 1 - j) * Math.min(0.03, 0.55 / all.length) }));

function coin(g, x, y, r, o = {}) {
  const { spin = 0, alpha = 1, col = 0 } = o;     // col: 0 gold → 1 blue
  const sx = 0.35 + 0.65 * Math.abs(Math.cos(spin));
  const hi = E.mix(GOLD_HI, '#A9C6F2', col), mid = E.mix(GOLD, BLUE, col), lo = E.mix(GOLD_LO, '#16315E', col);
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(sx, 1);
  g.shadowColor = rgba(col > 0.5 ? BLUE : GOLD, 0.45); g.shadowBlur = 10;
  const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, hi); gr.addColorStop(0.5, mid); gr.addColorStop(1, lo);
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r * 0.68, 0, TAU); g.stroke();
  g.restore();
}

// ── Stage / camera ───────────────────────────────────────────────────────
function stage(g, cam) {
  E.bg(g, { cx: W * 0.5, cy: H * 0.30 });
  E.grid(g, { ox: W / 2 - cam.x * cam.zoom, oy: H / 2 - cam.y * cam.zoom, scale: cam.zoom });
  E.glow(g, W * 0.82, H * 0.18, 700, BLUE, 0.05);
}
function camAt(t) {
  let zoom = 1, cx = 490, cy = 1070;          // content lifted 60 px to make room for the subtitles
  if (t < T.freeze) zoom = lerp(1.0, 1.04, eio(seg(t, 0, T.freeze)));
  else if (t < T.thaw) { const u = eo(seg(t, T.freeze, T.thaw)); zoom = lerp(1.04, 1.07, u); cy = lerp(1070, 1060, u); }
  else { const u = eio(seg(t, T.idLock - 0.2, T.steps[0])); zoom = lerp(1.07, 1.0, u); cy = lerp(1060, 1070, u); }
  return { x: cx, y: cy, zoom };
}
const applyCam = (g, c) => g.setTransform(c.zoom, 0, 0, c.zoom, W / 2 - c.x * c.zoom, H / 2 - c.y * c.zoom);

// ── The box ("Their model") ──────────────────────────────────────────────
function learning(t) { return clamp(seg(frozen(t), -1, T.freeze)); }   // 0 → 1 as the budget pours in
function box(g, t) {
  const off = seg(t, T.thaw, T.boxOff);
  if (off >= 1) return;
  const sy = off < 0.55 ? lerp(1, 0.03, ei(off / 0.55)) : 0.03, sx = off < 0.55 ? lerp(1, 1.08, off / 0.55) : lerp(1.08, 0, ei((off - 0.55) / 0.45));
  g.save(); g.translate(BOXC[0], BOXC[1]); g.scale(sx, sy); g.translate(-BOXC[0], -BOXC[1]);
  const L = learning(t), { x, y, w, h, depth: d } = BOX;
  // the glow it keeps for itself
  E.glow(g, BOXC[0], BOXC[1], 300, '#C9D4EE', 0.05 + 0.10 * L);
  // top face with the slot
  const top = new Path2D(); top.moveTo(x, y); top.lineTo(x + w, y); top.lineTo(x + w - 34, y - d); top.lineTo(x + 34, y - d); top.closePath();
  const gt = g.createLinearGradient(0, y - d, 0, y); gt.addColorStop(0, '#2A3040'); gt.addColorStop(1, '#1D2230');
  g.fillStyle = gt; g.fill(top); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.stroke(top);
  g.fillStyle = '#05060A'; rr(g, SLOT[0] - 90, SLOT[1] - 6, 180, 12, 6); g.fill();
  g.strokeStyle = `rgba(220,228,245,${0.15 + 0.5 * L})`; rr(g, SLOT[0] - 90, SLOT[1] - 6, 180, 12, 6); g.stroke();
  // front face
  E.panel(g, x, y, w, h, { r: 16, fill: '#151923', shadow: 1.2 });
  // seams glow brighter as it learns
  g.save(); g.strokeStyle = `rgba(214,224,248,${0.06 + 0.32 * L})`; g.lineWidth = 2; g.shadowColor = `rgba(214,224,248,${0.6 * L})`; g.shadowBlur = 16 * L;
  rr(g, x + 14, y + 14, w - 28, h - 28, 10); g.stroke(); g.restore();
  // lock
  const lx = BOXC[0], ly = y + 92;
  g.save(); g.strokeStyle = '#8A90A0'; g.lineWidth = 6; g.beginPath(); g.arc(lx, ly - 8, 20, Math.PI, 0); g.stroke();
  g.fillStyle = '#8A90A0'; rr(g, lx - 30, ly - 8, 60, 46, 8); g.fill(); g.fillStyle = '#151923'; g.beginPath(); g.arc(lx, ly + 12, 6, 0, TAU); g.fill(); g.restore();
  // label
  g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(46, 600); g.fillStyle = '#C9CED9';
  if (g.letterSpacing !== undefined) g.letterSpacing = '-0.5px';
  g.fillText('Their model', BOXC[0], y + 210); if (g.letterSpacing !== undefined) g.letterSpacing = '0px'; g.restore();
  // learning line along the bottom (theirs)
  g.save(); g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, x + 60, y + h - 62, w - 120, 8, 4); g.fill();
  g.fillStyle = `rgba(214,224,248,${0.5 + 0.4 * L})`; g.shadowColor = 'rgba(214,224,248,.7)'; g.shadowBlur = 10;
  rr(g, x + 60, y + h - 62, (w - 120) * L, 8, 4); g.fill(); g.restore();
  g.restore();
  // switch-off flash line
  if (off > 0.45 && off < 1) { const a = Math.sin(seg(off, 0.45, 1) * Math.PI); g.save(); g.globalCompositeOperation = 'lighter'; E.glow(g, BOXC[0], BOXC[1], 160 * (1 - off) + 20, '#DDE6FA', 0.5 * a); g.restore(); }
}

// ── Coins before / after the freeze ──────────────────────────────────────
function stream(g, t) {
  const tm = frozen(t);
  if (t >= T.thaw) return;
  // behind the box top: coins disappear into the slot (clip below slot line)
  for (const c of COINS) {
    const { u, p } = coinPos(c, tm); if (u < 0 || u > 1) continue;
    const pts = []; for (let k = 6; k >= 0; k--) { const q = coinPos(c, tm - k * 0.03); if (q.u >= 0) pts.push(q.p); }
    if (pts.length > 1) E.trail(g, pts, { color: GOLD, width: 5, alpha: 0.4 });
    const sink = seg(u, 0.86, 1);   // drop into the slot
    coin(g, p[0], p[1] + sink * 10, 20 * (1 - 0.5 * sink), { spin: c.spin + tm * 7, alpha: 1 - sink });
  }
}
function gather(g, t) {
  if (t < T.thaw || t > T.idLock + 0.1) return;
  for (const k of CAUGHT) {
    const start = k.land - 0.62, u = seg(t, start, k.land);
    const side = k.from[0] < C[0] ? -1 : 1;
    const ctrl = [lerp(k.from[0], C[0], 0.5) + side * 120, Math.min(k.from[1], C[1]) - 120];
    const q = back(u, 1.2);
    const pts = []; for (let s = 8; s >= 0; s--) { const uu = seg(t - s * 0.025, start, k.land); pts.push(bez(k.from, ctrl, C, clamp(back(uu, 1.2), 0, 1))); }
    if (u > 0 && u < 1) E.trail(g, pts, { color: u < 0.45 ? GOLD : BLUE, width: 5, alpha: 0.75 });
    const p = bez(k.from, ctrl, C, clamp(q, 0, 1));
    coin(g, p[0], p[1], 20 * (1 - 0.6 * u), { spin: k.c.spin + T.freeze * 7 + u * 6, col: ss(u), alpha: u >= 1 ? 0 : 1 });
  }
}

// ── The ID and the loop ──────────────────────────────────────────────────
function idBadge(g, t) {
  // the core grows as coins arrive, then locks into the ID
  const landed = CAUGHT.filter(k => t >= k.land).length / Math.max(1, CAUGHT.length);
  if (t >= T.thaw && t < T.idLock + 0.1 && landed > 0) {
    const r = 14 + 46 * landed, fade = 1 - seg(t, T.idLock - 0.05, T.idLock + 0.1);
    E.glow(g, C[0], C[1], r * 3, BLUE, 0.45 * fade);
    E.litShape(g, (() => { const p = new Path2D(); p.arc(C[0], C[1], r, 0, TAU); return p; })(), { accent: true, glowR: 24, alpha: fade, bbox: [C[0] - r, C[1] - r, 2 * r, 2 * r] });
  }
  const pop = back(seg(t, T.idLock - 0.08, T.idLock + 0.22), 1.5);
  if (pop <= 0) return;
  const lap = t > T.lapStart ? (t - T.lapStart) / T.lap : -1;
  const beat = lap >= 0 ? Math.max(0, 1 - ((lap % 1) * T.lap) / 0.25) : 0;   // a small pulse each time Prove feeds it
  const s = pop * (1 + 0.05 * beat), w = 210, h = 150;
  g.save(); g.translate(C[0], C[1]); g.scale(s, s);
  E.glow(g, 0, 0, 220, BLUE, 0.28 + 0.1 * beat);
  const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, 26);
  E.litShape(g, p, { accent: true, glowR: 34, bbox: [-w / 2, -h / 2, w, h] });
  g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(-48, -6, 20, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(-48, 40, 32, 20, 0, Math.PI, 0); g.fill();
  g.font = font(52, 700); g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.fillText('ID', 0, 10);
  g.restore();
}
function ring(g, t) {
  const draw = eio(seg(t, T.ring, T.ring + 1.0));
  if (draw <= 0) return;
  const lap = t > T.lapStart ? (t - T.lapStart) / T.lap : 0;
  const bright = clamp(0.25 + 0.12 * Math.floor(lap) + 0.35 * seg(t, T.steps[0], T.steps[3]), 0, 0.85);
  g.save();
  g.strokeStyle = rgba(BLUE, bright); g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(C[0], C[1], R, ANG[0], ANG[0] + TAU * draw); g.stroke();
  // chevrons along the ring, clockwise, between the steps
  for (let k = 0; k < 4; k++) {
    const a = ANG[k] + Math.PI / 4, on = draw > (k + 0.5) / 4;
    if (!on) continue;
    const x = C[0] + R * Math.cos(a), y = C[1] + R * Math.sin(a);
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.strokeStyle = rgba(BLUE_TXT, 0.3 + bright * 0.6); g.lineWidth = 3;
    g.beginPath(); g.moveTo(-9, -10); g.lineTo(3, 0); g.lineTo(-9, 10); g.stroke(); g.restore();
  }
  // the pulse running the loop
  if (t > T.steps[0]) {
    const a0 = t < T.lapStart ? lerp(ANG[0], ANG[0] + TAU * 0.75, eio(seg(t, T.steps[0], T.steps[3]))) : ANG[0] + TAU * 0.75 + TAU * lap;
    const pts = []; for (let k = 14; k >= 0; k--) { const a = a0 - k * 0.045; pts.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }
    E.trail(g, pts, { color: '#8DB4F0', width: 7, alpha: 0.9 });
    E.glow(g, pts[pts.length - 1][0], pts[pts.length - 1][1], 40, BLUE, 0.6);
  }
  g.restore();
}
function stepLit(k, t) { return ss(seg(t, T.steps[k] - 0.06, T.steps[k] + 0.14)); }
function pills(g, t) {
  g.save(); g.font = font(44, 600); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 0; k < 4; k++) {
    const app = back(seg(t, T.ring + 0.25 * k, T.ring + 0.25 * k + 0.3), 1.3); if (app <= 0) continue;
    const [x, y] = node(k), lit = stepLit(k, t);
    const tw = g.measureText(STEPS[k]).width, w = tw + 56, h = 78;
    // a lap pulse passing a node makes it flash
    let flash = 0; if (t > T.lapStart) { const ph = (((t - T.lapStart) / T.lap) % 1 + 1) % 1; const at = ((k + 1) % 4) / 4; const d = Math.min(Math.abs(ph - at), 1 - Math.abs(ph - at)); flash = Math.max(0, 1 - d * 10); }
    g.save(); g.translate(x, y); g.scale(app, app);
    E.panel(g, -w / 2, -h / 2, w, h, { r: h / 2, fill: E.mix('#12151C', '#162744', lit), shadow: 0.6, stroke: rgba(BLUE, 0.12 + 0.6 * lit) });
    if (lit > 0) E.glow(g, 0, 0, w * 0.6, BLUE, (0.16 + 0.14 * flash) * lit);
    g.fillStyle = E.mix('#6A7080', '#F2F4F8', lit); g.fillText(STEPS[k], 0, 2);
    g.restore();
  }
  g.restore();
}
function sparks(g, t) {      // each lap, a result leaves Prove and teaches the ID, then Understand
  if (t < T.lapStart) return;
  const lap = (t - T.lapStart) / T.lap, ph = lap % 1, n = Math.floor(lap);
  if (n < 0) return;
  const u = seg(ph, 0.0, 0.35); if (u <= 0 || u >= 1) return;
  const a = node(3), p = bez(a, [a[0] + 40, C[1] - 10], C, eio(u));
  const pts = []; for (let k = 6; k >= 0; k--) pts.push(bez(a, [a[0] + 40, C[1] - 10], C, eio(seg(ph - k * 0.012, 0, 0.35))));
  E.trail(g, pts, { color: '#8DB4F0', width: 4, alpha: 0.8 });
  E.litShape(g, E.sparklePath(p[0], p[1], 12, 0.3), { accent: true, glowR: 14, bbox: [p[0] - 12, p[1] - 12, 24, 24] });
}

// ── Headlines (the captions) ─────────────────────────────────────────────
const HEAD = [
  { id: 'h1', lines: ['Your budget trains', 'their model.'], t0: 0, t1: T.h2 },
  { id: 'h2', lines: ['You pay for the learning.', 'You keep none of it.'], t0: T.h2, t1: T.h3 - 0.1 },
  { id: 'h3', lines: [[['Growth Brain', '#F2F4F8', 600], [' by iCustomer', '#9AA1B2', 500]]], t0: T.h3, t1: T.pale + 0.4 },
];
const lineParts = l => typeof l === 'string' ? [[l, '#F2F4F8', 600]] : l;
function headline(g, t) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textBaseline = 'alphabetic';
  if (g.letterSpacing !== undefined) g.letterSpacing = `${-0.02 * HPX}px`;
  for (const h of HEAD) {
    if (t < h.t0 - 0.001 || t >= h.t1) continue;
    const inU = h.t0 <= 0 ? 1 : back(seg(t, h.t0, h.t0 + 0.22), 1.3), outU = seg(t, h.t1 - 0.16, h.t1);
    h.lines.forEach((ln, li) => {
      const y0 = HY + li * HLH, sy = 1 - ei(outU), dy = (1 - inU) * 26;
      if (sy <= 0.01) return;
      g.save(); g.globalAlpha = clamp(inU * 1.4); g.translate(0, y0); g.scale(1, sy); g.translate(0, -y0);
      let x = HX;
      for (const [txt, col, wt] of lineParts(ln)) { g.font = font(HPX, wt); g.fillStyle = col; g.fillText(txt, x, y0 + 64 + dy); x += g.measureText(txt).width; }
      g.restore();
    });
  }
  if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  g.restore();
}
export function TEXTS(t) {
  const out = [];
  for (const h of HEAD) if (t >= h.t0 && t < h.t1) out.push({ id: h.id, text: h.lines.map(l => lineParts(l).map(p => p[0]).join('')).join(' '), x0: HX, y0: HY, x1: HX + HMAXW, y1: HY + h.lines.length * HLH });
  if (t < T.thaw) out.push({ id: 'box', text: 'Their model', x0: BOX.x + 60, y0: BOX.y + 170, x1: BOX.x + BOX.w - 60, y1: BOX.y + 225 });
  for (let k = 0; k < 4; k++) if (t >= T.steps[k] && t < T.pale) { const [x, y] = node(k); out.push({ id: 's' + k, text: STEPS[k], x0: x - 140, y0: y - 39, x1: x + 140, y1: y + 39 }); }
  return out;
}

// ── Watermark, light sweep, hand-off (same as Short 1) ───────────────────
function watermark(g, a = 0.6) {
  const w = 210, h = w * 20 / 168;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(IMG.lockW, 90, 128, w, h); g.restore();
}
function sweep(g, srcA, srcB, p, soft) {
  g.drawImage(srcA, 0, 0); if (p <= 0) return;
  const front = -soft + p * (H + soft * 2);
  const [c, cg] = E.buf('sweep', W, H); cg.drawImage(srcB, 0, 0); cg.globalCompositeOperation = 'destination-in';
  const gr = cg.createLinearGradient(0, front - soft, 0, front); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cg.fillStyle = gr; cg.fillRect(0, 0, W, H); g.drawImage(c, 0, 0);
}

export { DUR };
export function renderFilm(g, t) {
  const cam = camAt(t);
  const [cA, gA] = E.buf('A', W, H);
  stage(gA, cam); applyCam(gA, cam);
  stream(gA, t); box(gA, t); gather(gA, t);
  ring(gA, t); pills(gA, t); sparks(gA, t); idBadge(gA, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cA, 0, 0);
  E.vignette(g, 0.5); headline(g, t); subtitles(g, t, BLUE); watermark(g);
  if (t >= T.pale) {
    const [cD, gD] = E.buf('D', W, H); gD.drawImage(g.canvas, 0, 0);
    const p = ss(seg(t, T.pale, T.paleEnd));
    const [cE, gE] = E.buf('E', W, H); sweep(gE, cD, IMG.outro0, p, 36); g.drawImage(cE, 0, 0);
    if (p > 0 && p < 1) {
      const front = -36 + p * (H + 72), gb = g.createLinearGradient(0, front, 0, front + 150);
      gb.addColorStop(0, 'rgba(200,214,245,.5)'); gb.addColorStop(0.3, 'rgba(160,185,235,.18)'); gb.addColorStop(1, 'rgba(160,185,235,0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gb; g.fillRect(0, front, W, 150); g.restore();
    }
  }
}
export function renderCover(g) {
  const t = 2.2, cam = camAt(t);
  const [cA, gA] = E.buf('A', W, H); stage(gA, cam); applyCam(gA, cam); stream(gA, t); box(gA, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cA, 0, 0); E.vignette(g, 0.5); headline(g, 0.5); watermark(g, 0.75);
}

// ── Events for the mixer ─────────────────────────────────────────────────
export function buildEvents() {
  const ev = [];
  COINS.forEach(c => { const tl = c.t0 + c.dur; if (tl > 0 && tl < T.freeze) ev.push({ t: tl, type: 'coin_in', pan: (c.dst[0] - 490) / 300 }); });
  ev.push({ t: T.freeze, type: 'freeze' }, { t: T.thaw, type: 'box_off' });
  CAUGHT.forEach(k => ev.push({ t: k.land, type: 'gather' }));
  ev.push({ t: T.idLock, type: 'id_lock' }, { t: T.ring, type: 'ring', dur: 1.0 });
  for (let k = 0; k < 4; k++) ev.push({ t: T.ring + 0.25 * k + 0.15, type: 'pill_in', k });
  T.steps.forEach((t, k) => ev.push({ t, type: 'step', k }));
  for (let n = 0; T.lapStart + n * T.lap < T.pale; n++) ev.push({ t: T.lapStart + n * T.lap, type: 'lap', n });
  ev.push({ t: T.pale - 0.1, type: 'pale', dur: T.paleEnd - T.pale });
  return ev.sort((a, b) => a.t - b.t);
}
