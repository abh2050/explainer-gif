// Screen recording plus stopwatch: a chat window on top, and the clock that explains it underneath.
const TTFT = 800, ITL = 50, SLOW = 3;                             // milliseconds, milliseconds, playback slowdown
const WORDS = 'Short replies finish early, but a static batch keeps their slots until the longest reply ends. Continuous batching gives those slots to waiting requests.'.split(' ');
const TOTAL = TTFT + (WORDS.length - 1) * ITL, SENT = -.6;
const at = ms => SENT + ms / 1000 * SLOW;                         // model time to GIF time
const STORY = {
  eyebrow: 'LLM response time', note: `Illustrative, ${SLOW}x slower than real time`, duration: 9,
  beats: [
    { at: 0, headline: 'The user waits for the *first token*' },
    { at: at(TTFT) + .1, headline: 'Then the reply *streams* in' },
    { at: at(TOTAL) + .3, headline: `First token took *${Math.round(TTFT / TOTAL * 100)}%* of the time` },
  ],
};
function scene(t) {
  const ms = clamp((t - SENT) / SLOW * 1000, 0, TOTAL), shown = ms < TTFT ? 0 : Math.min(WORDS.length, 1 + Math.floor((ms - TTFT) / ITL + 1e-6));
  const ask = 'Why are my GPU slots idle?', aw = width(ask, { size: 36, w: 600 }) + 56;
  let b = rect(968 - aw, 300, aw, 84, { r: 26, fill: C.blue }) + text(968 - aw + 28, 354, ask, { size: 36, w: 600, fill: C.onColor });
  b += rect(112, 420, 800, 320, { r: 26, fill: C.deep });
  if (!shown) for (let i = 0; i < 3; i++) b += circle(164 + i * 40, 484 - 10 * Math.max(0, Math.sin(t * 7 - i * .9)), 11, { fill: C.mute });
  let x = 146, y = 482; const o = { size: 36, w: 500 }, sp = width('a a', o) - width('aa', o);
  WORDS.forEach((w, i) => { const wd = width(w, o); if (x + wd > 880) { x = 146; y += 54; }
    if (i < shown) b += text(x, y, w, { ...o, fill: i === shown - 1 && shown < WORDS.length ? C.blue : C.ink }); x += wd + sp; });
  let s = win('chat', 80, 208, 920, 562, 'Chat', b);
  // the clock
  const X0 = 84, LEN = 912, px = m => X0 + m / TOTAL * LEN, BY = 948, BH = 96, fin = seg(t, at(TOTAL) + .3, at(TOTAL) + .7);
  s += text(84, 866, 'Time since the user pressed send', { size: 30, w: 600, fill: C.mute }) + text(996, 880, `${(ms / 1000).toFixed(2)} s`, { size: 72, w: 800, a: 'end' });
  s += rect(X0, BY, LEN, BH, { r: 14, fill: C.deep }) + rect(X0, BY, px(Math.min(ms, TTFT)) - X0 - 4, BH, { r: 14, fill: C.accent });
  for (let i = 0; i < shown - 1; i++) s += rect(px(TTFT + i * ITL) + 1, BY, ITL / TOTAL * LEN - 5, BH, { r: 5, fill: C.blue });
  s += text(X0, 1096, 'Wait for first token', { size: 30, w: 600, fill: C.mute }) + text(X0, 1164, ms < TTFT ? `${Math.round(ms / 10) * 10} ms` : `${TTFT} ms`, { size: 60 , w: 800, fill: C.accent });
  s += g(text(px(TTFT), 1096, 'Gap between tokens', { size: 30, w: 600, fill: C.mute }) + text(px(TTFT), 1164, `${ITL} ms`, { size: 60, w: 800, fill: C.blue }), { o: seg(t, at(TTFT) + .3, at(TTFT) + .7) });
  return s + (fin ? rect(X0 - 6, BY - 6, px(TTFT) - X0 + 8, BH + 12, { r: 18, stroke: C.ink, sw: 5, o: fin }) : '');
}
