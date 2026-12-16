// timeline.js: one source of truth for picture, sound and checks. Change times here, never inside film.js or mix.py.
// The story is 476 frames (15.867 s); the supplied outro adds 124 frames (4.133 s): 600 frames = 20.0 s at 30 fps.
export const FPS = 30;
export const BPM = 100, BEAT = 60 / BPM, SIX = BEAT / 4;
export const STORY_FRAMES = 476, OUTRO_FRAMES = 124;
export const DUR = STORY_FRAMES / FPS;
export const TOTAL = (STORY_FRAMES + OUTRO_FRAMES) / FPS;

// TEMPLATE beats: replace with your story's. Keep freeze/thaw (the turn) and pale/paleEnd (the hand-off) if you use them.
export const T = {
  h2: 3.20,            // headline 2
  freeze: 6.00,        // the problem stops mid-motion; digital silence until thaw
  thaw: 6.30,          // first sound after the silence: the turn
  h3: 6.60,            // product headline
  rows: [8.20, 8.80, 9.40],   // rows light (snap these to spoken words after TTS: line start + word onset)
  pale: 14.90, paleEnd: 15.70, // light sweep onto the outro's first frame (story ends 15.867)
};
// When each voice line starts. The last line is said over the outro, landing with its "Start Free Today" (~STORY + 2.0 s).
export const VO = { l1: 0.25, l2: 3.10, l3: 6.70, l4: 17.95 };
