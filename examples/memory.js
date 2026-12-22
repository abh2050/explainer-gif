// Click through: a cursor changes one setting, and a physical object responds.
const STORY = {
  eyebrow: 'LLM memory sizing', note: 'Weights only, 1 GB = 1 billion bytes', duration: 10,
  beats: [
    { at: 0,   headline: '70B at FP16 *spills* off one GPU' },
    { at: 3.1, headline: 'INT8 fits, but only *just*' },
    { at: 6.1, headline: 'INT4 leaves *room for KV cache*' },
  ],
};
const PARAMS = 70, CAP = 80, MODES = [['FP16', 2], ['INT8', 1], ['INT4', .5]];
const GB = MODES.map(m => PARAMS * m[1]);                      // 140, 70, 35
const CLICK = [3.0, 6.0], PX = 5.3, FLOOR = 1150, BX = 130, BW = 380;
function scene(t) {
  const mode = t < CLICK[0] ? 0 : t < CLICK[1] ? 1 : 2;
  const gb = keys(t, [[0, 140], [CLICK[0], 140], [CLICK[0] + .7, 70], [CLICK[1], 70], [CLICK[1] + .7, 35]], E.io);
  let s = ''; const bx = i => 84 + i * 310, sel = lerp(lerp(bx(0), bx(1), seg(t, 3, 3.25)), bx(2), seg(t, 6, 6.25));
  s += rect(80, 208, 920, 96, { r: 20, fill: C.deep }) + rect(sel, 212, 292, 88, { r: 17, fill: C.blue });
  MODES.forEach((m, i) => s += text(bx(i) + 146, 270, m[0], { size: 38, w: 700, mono: true, a: 'middle', fill: i === mode ? C.onColor : C.mute }));
  // GPU as an open bin
  const top = FLOOR - CAP * PX;
  s += rect(BX - 22, top, BW + 44, CAP * PX + 22, { r: 18, fill: C.deep });
  for (let i = 0; i < 14; i++) {                                 // one brick is 10 GB
    const h = clamp(gb - i * 10, 0, 10) * PX, drop = seg(t, -1 + i * .02, -.5, E.out), y = FLOOR - i * 10 * PX - h, over = i >= 8;
    s += rect(BX, lerp(y - 60, y, drop) + 3, BW, h - 6, { r: 8, fill: over ? C.red : C.blue });
  }
  s += path(`M${BX-22} ${top}V${FLOOR+4}Q${BX-22} ${FLOOR+22} ${BX-4} ${FLOOR+22}H${BX+BW+4}Q${BX+BW+22} ${FLOOR+22} ${BX+BW+22} ${FLOOR+4}V${top}`, { stroke: C.ink, sw: 7, cap: 'round' });
  s += line(BX - 22, top, BX + BW + 60, top, { stroke: C.accent, sw: 5, dash: '4 14' });
  s += text(BX + BW + 74, top + 11, '80 GB GPU limit', { size: 32, w: 700, fill: C.accent });
  // readout
  s += text(604, 440, 'Model weights', { size: 32, w: 600, fill: C.mute }) + text(598, 556, `${Math.round(gb)} GB`, { size: 118, w: 800, ls: -3, fill: gb > CAP ? C.red : C.ink });
  const left = CAP - gb, ok = left >= 0;
  s += text(604, 880, ok ? 'Left for KV cache' : 'Does not fit', { size: 32, w: 600, fill: C.mute }) +
       text(598, 996, `${Math.round(Math.abs(left))} GB`, { size: 118, w: 800, ls: -3, fill: ok ? C.green : C.red }) +
       text(604, 1050, ok ? 'free on the card' : 'over the limit', { size: 32, w: 600, fill: ok ? C.green : C.red });
  if (ok) { const room = left * PX; if (room > 60) s += text(BX + BW/2, FLOOR - gb * PX - room/2 + 12, 'KV cache space', { size: 34, w: 700, a: 'middle', fill: C.green, o: seg(t, CLICK[1] + .6, CLICK[1] + 1) }); }
  return s + cursor(t, [{ t: 0, x: 900, y: 620 }, { t: 3, x: 626, y: 250, click: true, move: .9 }, { t: 4.4, x: 900, y: 620, move: .8 }, { t: 6, x: 936, y: 250, click: true, move: .8 }, { t: 7.6, x: 900, y: 620, move: .8 }]);
}
