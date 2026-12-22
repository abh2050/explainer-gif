// Assembly line: tokens are drafted, checked, corrected and collected. Every count comes from ROUNDS.
const STORY = {
  eyebrow: 'Speculative decoding', duration: 12,
  beats: [
    { at: 0,   headline: 'A small model *drafts* 4 tokens' },
    { at: 1.8, headline: 'A large model *checks* all 4 at once' },
    { at: 5.0, headline: 'It *replaces* the first wrong token' },
    { at: 9.4, headline: '' },
  ],
};
// ok = drafts accepted; next = the token the large model adds itself. Times: s start, c check, f fly to the output.
const ROUNDS = [
  { draft: ['The', 'cache', 'stores', 'keys'], ok: 4, next: 'and',   s: -.35, c: 1.9, f: 3.0 },
  { draft: ['values', 'so', 'every', 'old'],   ok: 2, next: 'each',  s: 3.8, c: 4.9, f: 6.0 },
  { draft: ['new', 'step', 'stays', 'low'],    ok: 3, next: 'cheap', s: 6.8, c: 7.8, f: 8.7 },
];
let made = 0; ROUNDS.forEach(r => { r.first = made; made += r.ok + 1; });
const TOTAL = made, PASSES = ROUNDS.length;
STORY.beats[3].headline = `${PASSES} large passes made *${TOTAL} tokens*`;

const CW = 208, CH = 78, colX = i => 84 + CW/2 + i * 234.6, OUTY = 868;
const outPos = n => [colX(n % 4), OUTY + Math.floor(n / 4) * 112];
const tok = (x, y, s, fill, o = {}) => chip(x, y, s, { size: 34, width: CW, h: CH, r: 14, fill, stroke: C.stage, ink: C.onColor, ...o });

function scene(t) {
  let s = '';
  const passes = ROUNDS.filter(r => t >= r.c).length, drafting = ROUNDS.some(r => t >= r.s && t < r.s + .9);
  s += rect(80, 208, 420, 120, { r: 18, fill: C.panel, stroke: drafting ? C.blue : C.line, sw: 4 }) + text(112, 280, 'Small draft model', { size: 34, w: 700 });
  s += text(996, 250, 'Large model passes', { size: 28, w: 600, fill: C.mute, a: 'end' }) + text(996, 330, passes, { size: 84, w: 800, a: 'end', fill: t > 9.4 ? C.accent : C.ink });
  const end = seg(t, 9.4, 9.8);
  for (let i = 0; i < 4; i++) s += rect(colX(i) - CW/2, 376, CW, CH, { r: 14, stroke: C.line, sw: 2, dash: '6 7', o: 1 - end });
  // large model: a wide press that dips onto the drafts
  const hit = Math.max(...ROUNDS.map(r => pulse(t, r.c - .2, .5))), y0 = 500 - hit * 34;
  s += rect(80, y0, 920, 150, { r: 20, fill: C.panel, stroke: hit > .05 ? C.accent : C.line, sw: 5 }) + text(540, y0 + 90, 'Large target model', { size: 46, w: 800, a: 'middle' });
  s += text(84, 784, 'Output', { size: 30, w: 600, fill: C.mute });
  for (let n = 0; n < TOTAL; n++) { const [x, y] = outPos(n); s += rect(x - CW/2, y - CH/2, CW, CH, { r: 14, fill: C.deep }); }
  for (const r of ROUNDS) {
    if (t < r.s) continue;
    const fly = i => seg(t, r.f + i * .07, r.f + .5 + i * .07);
    r.draft.forEach((w, i) => {
      const a = seg(t, r.s + i * .18, r.s + .36 + i * .18, E.out); if (!a) return;
      const good = i < r.ok, x = lerp(290, colX(i), a), y = lerp(268, 415, a), seen = t >= r.c + .1;
      if (good) { const [ox, oy] = outPos(r.first + i), p = fly(i); s += tok(lerp(x, ox, p), lerp(y, oy, p), w, C.blue, { s: a }) + (p < .05 ? check(x + 92, y - 32, 21, (t - r.c - .1) / .3) : ''); }
      else { const d = seg(t, r.f - .3, r.f + .1, E.in); if (d < 1) s += tok(x, y, w, seen ? C.red : C.blue, { s: a * (1 - d * .4), o: 1 - d }); }
    });
    const b = seg(t, r.c + .45, r.c + .8, E.out);               // the token the large model writes itself
    if (b) { const [ox, oy] = outPos(r.first + r.ok), p = fly(r.ok); s += tok(lerp(540, ox, p), lerp(lerp(575, 706, b), oy, p), r.next, C.violet, { s: lerp(.5, 1, b), o: b }); }
  }
  if (end) {                                                      // payoff: one block per large pass
    const row = (y, label, n, color) => text(84, y + 25, label, { size: 28, w: 600, fill: C.mute, o: end }) +
      Array.from({ length: n }, (_, i) => rect(330 + i * 47, y - 6, 39 , 44, { r: 8, fill: color, o: seg(t, 9.5 + i * .04, 9.7 + i * .04) })).join('') +
      text(996, y + 30, n, { size: 40, w: 800, a: 'end', fill: color, o: end });
    s += row(372, 'Without drafts', TOTAL, C.mute) + row(434, 'With drafts', PASSES, C.accent);
  }
  return s;
}
