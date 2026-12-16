// timeline.js — one source of truth for picture, sound and checks.
// 100 BPM, 4/4: beat 0.60 s, bar 2.40 s, sixteenth 0.15 s.
export const FPS = 30;
export const BPM = 100, BEAT = 60 / BPM, SIX = BEAT / 4;
export const STORY_FRAMES = 476, OUTRO_FRAMES = 124;
export const DUR = STORY_FRAMES / FPS;            // 15.8667 s of story; the supplied outro is appended at mux
export const TOTAL = (STORY_FRAMES + OUTRO_FRAMES) / FPS;   // 20.0 s

// Key times (s). Row hits are snapped to the voice's word onsets after TTS (voices/words.json).
export const T = {
  h2: 3.10,            // headline 2 + site card folds into analytics
  freeze: 7.90,        // everything stops, digital silence
  light: 8.20,         // light band starts (first sound after the silence)
  lightEnd: 9.45,
  row: [10.52, 11.06, 11.74],  // People / Companies / AI: l3 at 8.30 + word onsets 2.22 / 2.76 / 3.44 (voices/words.json)
  shrink: 12.25,       // card tucks up to the rows
  pale: 14.90,         // full-frame light sweep to the outro's daylight
  paleEnd: 15.70,
};

// Cursor landings in the analytics shot (each ticks a bar up), on the sixteenth grid.
export const LAND = [3.90, 4.20, 4.65, 4.95, 5.25, 5.55, 5.85, 6.30, 6.60, 6.90, 7.20, 7.50];
// AI ghosts crossing the analytics card (no trail, no tick). The last one is caught by the freeze.
export const GHOST = [{ t: 4.50, y: 930 }, { t: 5.60, y: 1010 }, { t: 6.70, y: 870 }, { t: 7.35, y: 1060 }];
export const GHOST_DUR = 1.30;

// Voice placement (s). l4 lands over the outro, under its "Start Free Today".
export const VO = { l1: 0.25, l2: 3.02, l3: 8.30, l4: 17.95 };   // l4 lands with the outro's CTA text (outro +2.1 s)
