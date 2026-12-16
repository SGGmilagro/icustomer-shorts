// node tools/dump_timeline.mjs → timeline.json (read by mix.py, cues and checks). Dumps every export of timeline.js.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as TL from '../timeline.js';
const out = fileURLToPath(new URL('../timeline.json', import.meta.url));
writeFileSync(out, JSON.stringify({ ...TL }, null, 1));
console.log('timeline.json', 'story', TL.DUR.toFixed(3), 's', 'total', TL.TOTAL.toFixed(3), 's');
