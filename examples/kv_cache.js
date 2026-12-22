// Wave over a grid: the same grid shows the waste first, then the waste drains away.
const PROMPT = 4, STEPS = 8;                                       // tokens in the prompt, tokens generated
const work = Array.from({ length: STEPS }, (_, s) => PROMPT + s);  // tokens the model reads at each step without a cache
const NO_CACHE = work.reduce((a, b) => a + b, 0), CACHED = PROMPT + STEPS - 1;
const STORY = {
  eyebrow: 'KV cache', duration: 10.5,
  beats: [
    { at: 0,   headline: 'Without a cache, work *repeats*' },
    { at: 4.4, headline: 'A KV cache *keeps* old results' },
    { at: 7.2, headline: `Work falls from ${NO_CACHE} tokens *to ${CACHED}*` },
  ],
};
const COLS = PROMPT + STEPS - 1, X = 208, Y = 424, CW = 72, RH = 95, A0 = -1.1, ROW = .55;
const isNew = (s, c) => s === 0 || c === work[s] - 1;
const born = (s, c) => A0 + s * ROW + c * .035;                    // when a cell is computed
const gone = (s, c) => 4.7 + s * .2 + c * .035;                    // when the cache makes it unnecessary
function scene(t) {
  let s = '', n = 0;
  for (let r = 0; r < STEPS; r++) {
    const seen = seg(t, A0 + r * ROW - .1, A0 + r * ROW + .15);
    s += text(84, Y + r * RH + 53, `Step ${r + 1}`, { size: 28, w: 600, fill: C.mute, o: lerp(.35, 1, seen) });
    for (let c = 0; c < work[r]; c++) {
      const x = X + c * CW, y = Y + r * RH, a = seg(t, born(r, c), born(r, c) + .25, E.back), d = isNew(r, c) ? 0 : seg(t, gone(r, c), gone(r, c) + .35);
      if (t >= born(r, c) && d < .5) n++;
      if (d > 0) s += rect(x + 2, y + 2, CW - 10, RH - 19, { r: 10, stroke: C.green, sw: 3, o: d * .75 });
      if (a > 0 && d < 1) s += g(rect(0, 0, CW - 6, RH - 15, { r: 12, fill: isNew(r, c) ? C.blue : C.accent }), { x, y, ox: (CW-6)/2, oy: (RH-15)/2, s: a * (1 - d) });
      if (a > .5) s += text(x + CW/2 - 3, y + 50, c + 1, { size: 28, w: 700, mono: true, a: 'middle', fill: d > .5 ? C.green : C.onColor });
    }
  }
  s += text(84, 244, 'Tokens processed', { size: 30, w: 600, fill: C.mute }) + text(80, 362, n, { size: 124, w: 800, ls: -3, fill: t > 7.2 ? C.green : C.ink });
  const key = (y, color, label, hollow, o = 1) => g(rect(620, y - 26, 34, 34, { r: 8, fill: hollow ? 'none' : color, stroke: hollow ? color : null, sw: 4 }) + text(672, y + 2, label, { size: 30, w: 600 }), { o });
  s += key(246, C.blue, 'New work') + key(302, C.accent, 'Repeated work', false, lerp(1, .35, seg(t, 6.4, 6.9))) + key(358, C.green, 'Read from the cache', true, seg(t, 4.5, 4.9));
  return s;
}
