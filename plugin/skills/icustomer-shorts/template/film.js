// film.js: the scenes of THIS Short. A working template: scattered dots (the problem) freeze, then snap into three rows
// (the product's answer). Replace the scene functions with your story; keep the render order and the exports.
// Read examples/*/film.js in the skill for two complete Shorts built on the same pieces.
import * as E from './engine.js';
import { T, DUR } from './timeline.js';
import { subtitles } from './subs.js';
import { W, H, BLUE, BLUE_TXT, INK, DIM, stage, applyCam, makeHeadlines, watermark, handoff, loadBrand } from './brand.js';
const { clamp, lerp, seg, ss, eo, eio, back, hash, TAU, rgba, font } = E;

export { DUR };
export const loadImages = () => loadBrand();
const PROBLEM = '#D9A84E';     // problem colour: only while the problem exists, gone after the turn

// ── Headlines: the on-screen story, one at a time, hook already up at frame 0 ──
const HEAD = makeHeadlines([
  { id: 'h1', lines: ['This is the', 'Shorts template.'], t0: 0, t1: T.h2 },
  { id: 'h2', lines: ['Now swap in', 'your story.'], t0: T.h2, t1: T.h3 - 0.1 },
  { id: 'h3', lines: [[['Product', INK, 600], [' by iCustomer', DIM, 500]]], t0: T.h3, t1: T.pale + 0.4 },
]);

// ── Layout (camera space; the camera centre sits a little low to leave room for the subtitles) ──
const CARD = { x: 140, y: 720, w: 700, h: 560 };
const ROWS = ['People', 'Companies', 'AI'];
const rowY = k => CARD.y + 150 + k * 140;
const DOTS = Array.from({ length: 36 }, (_, i) => ({ i, x: CARD.x + 60 + hash(i * 3.1) * (CARD.w - 120), y: CARD.y + 90 + hash(i * 7.7) * (CARD.h - 160), ph: hash(i * 1.3) * TAU, row: i % 3 }));
const frozen = t => (t >= T.freeze && t < T.thaw) ? T.freeze : t;

function camAt(t) {
  const push = t < T.freeze ? eio(seg(t, 0, T.freeze)) : 1 - eio(seg(t, T.thaw, T.rows[0]));
  return { x: 490, y: 1070, zoom: lerp(1.0, 1.05, push) };
}

// ── Scenes ──────────────────────────────────────────────────────────────
function card(g, t) {
  E.panel(g, CARD.x, CARD.y, CARD.w, CARD.h, { r: 22, shadow: 1 });
  g.save(); g.font = font(30, 500, 'mono'); g.fillStyle = '#6A7080'; g.fillText('yourdata', CARD.x + 32, CARD.y + 50); g.restore();
  for (let k = 0; k < 3; k++) {                       // rows open one by one after the turn
    const on = back(seg(t, T.rows[k] - 0.25, T.rows[k] + 0.05), 1.2); if (on <= 0) continue;
    const lit = ss(seg(t, T.rows[k] - 0.05, T.rows[k] + 0.15));
    g.save(); g.globalAlpha = clamp(on);
    E.panel(g, CARD.x + 30, rowY(k) - 50, (CARD.w - 60) * on, 100, { r: 18, fill: E.mix('#12151C', '#162744', lit), stroke: rgba(BLUE, 0.15 + 0.5 * lit), shadow: 0.4 });
    g.font = font(44, 600); g.textBaseline = 'middle'; g.fillStyle = E.mix('#6A7080', INK, lit); g.fillText(ROWS[k], CARD.x + 70, rowY(k) + 2);
    g.restore();
  }
}
function dots(g, t) {
  const tm = frozen(t);
  for (const d of DOTS) {
    const fly = eio(seg(t, T.rows[d.row] - 0.45 + d.i * 0.006, T.rows[d.row] - 0.05 + d.i * 0.006));
    const wob = t < T.thaw ? 22 : 22 * (1 - fly);
    const x0 = d.x + Math.cos(tm * 1.3 + d.ph) * wob, y0 = d.y + Math.sin(tm * 1.7 + d.ph) * wob;
    const x1 = CARD.x + CARD.w - 80 - (d.i / 3 | 0) * 24, y1 = rowY(d.row);
    const x = lerp(x0, x1, fly), y = lerp(y0, y1, fly);
    const col = E.mix(PROBLEM, BLUE_TXT, ss(seg(t, T.thaw, T.thaw + 0.4)));
    g.save(); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.restore();
  }
}

// ── Render: stage → camera scenes → flat overlays (headline, subtitles, watermark) → hand-off ──
export function renderFilm(g, t) {
  const cam = camAt(t);
  const [cA, gA] = E.buf('A', W, H);
  stage(gA, cam); applyCam(gA, cam);
  card(gA, t); dots(gA, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cA, 0, 0);
  E.vignette(g, 0.5); HEAD.draw(g, t); subtitles(g, t, BLUE); watermark(g);
  handoff(g, t, T.pale, T.paleEnd);
}
// Cover: the hook over the most telling picture. No subtitles on the cover.
export function renderCover(g) {
  const t = 2.0, cam = camAt(t);
  const [cA, gA] = E.buf('A', W, H); stage(gA, cam); applyCam(gA, cam); card(gA, t); dots(gA, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cA, 0, 0); E.vignette(g, 0.5); HEAD.draw(g, 0.5); watermark(g, 0.75);
}
// Every text on screen (headlines and any label that must be read), for readcheck.
export function TEXTS(t) {
  const out = HEAD.texts(t);
  for (let k = 0; k < 3; k++) if (t >= T.rows[k] && t < T.pale) out.push({ id: 'row' + k, text: ROWS[k], x0: CARD.x + 70, y0: rowY(k) - 30, x1: CARD.x + 400, y1: rowY(k) + 30 });
  return out;
}
// Sound cues from the picture, read by mix.py through events.json.
export function buildEvents() {
  const ev = [{ t: T.freeze, type: 'freeze' }, { t: T.thaw, type: 'turn' }];
  T.rows.forEach((t, k) => ev.push({ t, type: 'row', k }));
  ev.push({ t: T.pale - 0.1, type: 'pale', dur: T.paleEnd - T.pale });
  return ev.sort((a, b) => a.t - b.t);
}
