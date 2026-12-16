// main.js: the page contract the renderer reads (DUR, render(t), EV, TEXTS, READY). Same for every Short.
import { renderFilm, renderCover, buildEvents, loadImages, TEXTS, DUR } from './film.js';
import { setCues } from './subs.js';
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 40px Inter`)).concat([document.fonts.load('400 40px JBMono')]));
await loadImages();
try { setCues(await (await fetch('cues.json')).json(), DUR); } catch { setCues([], DUR); }   // subtitles for the story part (none over the outro); cues.json is drafted by tools/make_cues.py
window.DUR = DUR;
window.EV = buildEvents();
window.TEXTS = TEXTS;
const Q = new URLSearchParams(location.search);
window.render = Q.has('cover') ? (() => renderCover(g)) : (t => renderFilm(g, t));
window.READY = true;
