// subs.js — burned-in subtitles of the voice, as the style's caption component:
// a dark translucent pill, 1 px light border, soft shadow, Inter 500, a small accent "speaking" dot.
// Bottom of the essential area (pill bottom at y 1440), inside x 100–880 so it stays clear of the button rail.
const PX = 44, LH = 56, PADX = 34, PADY = 20, MAXW = 780, CX = 490, BOTTOM = 1438;
let CUES = [];
export function setCues(c, until) { CUES = c.filter(q => q.t0 < until).map(q => ({ ...q, t1: Math.min(q.t1, until) })); }

function wrap(g, text, w) {           // one line if it fits, else two balanced lines (no stranded words)
  if (g.measureText(text).width <= w) return [text];
  const words = text.split(' '); let best = null;
  for (let k = 1; k < words.length; k++) {
    const l = words.slice(0, k).join(' '), r = words.slice(k).join(' ');
    const m = Math.max(g.measureText(l).width, g.measureText(r).width);
    if (m <= w && (!best || m < best.m)) best = { m, lines: [l, r] };
  }
  return best ? best.lines : [text];
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));

export function subtitles(g, t, accent = '#2966BC') {
  const i = CUES.findIndex(q => t >= q.t0 && t < q.t1);
  if (i < 0) return;
  const q = CUES[i];
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `500 ${PX}px Inter`;
  if (g.letterSpacing !== undefined) g.letterSpacing = '-0.2px';
  const lines = wrap(g, q.text, MAXW - PADX * 2 - 22);
  const tw = Math.max(...lines.map(l => g.measureText(l).width));
  const w = Math.min(MAXW, tw + PADX * 2 + 22), h = lines.length * LH + PADY * 2;
  // the pill stays up across back-to-back cues; it rises in only when it first appears, and squashes out at the end
  const prev = CUES[i - 1], next = CUES[i + 1];
  const joinedIn = prev && q.t0 - prev.t1 < 0.15, joinedOut = next && next.t0 - q.t1 < 0.15;
  const inU = joinedIn ? 1 : seg(t, q.t0, q.t0 + 0.16), outU = joinedOut ? 0 : seg(t, q.t1 - 0.12, q.t1);
  const textIn = seg(t, q.t0, q.t0 + 0.14);
  const x = CX - w / 2, y = BOTTOM - h + (1 - inU) * 14;
  g.globalAlpha = inU * (1 - outU);
  g.translate(CX, y + h / 2); g.scale(1, 1 - 0.6 * outU); g.translate(-CX, -(y + h / 2));
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
  g.fillStyle = 'rgba(12,14,20,.84)'; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 26); g.stroke();
  // speaking dot
  g.fillStyle = accent; g.shadowColor = accent; g.shadowBlur = 10;
  g.beginPath(); g.arc(x + PADX - 4, y + PADY + LH / 2, 6, 0, Math.PI * 2); g.fill(); g.shadowColor = 'transparent';
  // text, swapped with a small rise between cues
  g.fillStyle = '#EEF0F5'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.globalAlpha *= textIn;
  lines.forEach((l, k) => g.fillText(l, x + PADX + 18, y + PADY + LH / 2 + k * LH + (1 - textIn) * 8 + 1));
  g.restore();
}
