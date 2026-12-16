// timeline.js — one source of truth for picture, sound and checks. 100 BPM, 4/4, beat 0.60 s.
export const FPS = 30;
export const BPM = 100, BEAT = 60 / BPM, SIX = BEAT / 4;
export const STORY_FRAMES = 476, OUTRO_FRAMES = 124;
export const DUR = STORY_FRAMES / FPS;
export const TOTAL = (STORY_FRAMES + OUTRO_FRAMES) / FPS;

export const T = {
  h2: 3.35,          // headline 2
  freeze: 6.10,      // the stream stops mid-air, digital silence
  thaw: 6.40,        // box switches off; first sound after the silence
  boxOff: 6.70,      // box gone
  idLock: 7.30,      // coins have gathered into one ID
  h3: 7.45,          // "Growth Brain by iCustomer"
  ring: 8.20,        // ring starts drawing around the ID
  steps: [10.48, 10.80, 11.20, 11.92],   // Understand / Decide / Activate / Prove = l3 (7.20) + 'every' 3.28 / 'result' 3.56 / 'teaches' 4.00 / 'next' 4.72
  lapStart: 12.40, lap: 1.20,            // a pulse runs the loop
  pale: 14.90, paleEnd: 15.70,
};
export const COIN_EVERY = 0.05, COIN_FLY = 1.15, COIN_T0 = -1.4;   // the stream (already flowing at frame 0)
export const VO = { l1: 0.25, l2: 3.30, l3: 7.20, l4: 17.95 };   // l4 lands with the outro's CTA text
