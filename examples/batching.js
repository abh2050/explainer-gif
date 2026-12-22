// Process race: the same work runs two ways, and the picture is computed from a small simulation.
const STORY = {
  eyebrow: 'LLM inference scheduling', duration: 11.5,
  beats: [
    { at: 0,   headline: 'Static batches leave *slots idle*' },
    { at: 4.2, headline: 'Continuous batching *refills* slots' },
    { at: 8.4, headline: '' },
  ],
};
const LEN = [3, 9, 4, 6, 10, 2, 5, 3, 4, 8, 2, 6], SLOTS = 4;   // decode steps per request
const plan = LEN.map(n => ({ n }));
const stat = plan.map(r => ({ ...r })), cont = plan.map(r => ({ ...r }));
let t0 = 0; for (let b = 0; b < 12; b += SLOTS) { const m = Math.max(...LEN.slice(b, b + SLOTS)); for (let i = 0; i < SLOTS; i++) Object.assign(stat[b+i], { s: t0, slot: i, end: t0 + m }); t0 += m; }
const free = Array(SLOTS).fill(0); cont.forEach(r => { const k = free.indexOf(Math.min(...free)); Object.assign(r, { s: free[k], slot: k }); free[k] += r.n; });
const STEPS = { stat: t0, cont: Math.max(...free) };
const SAVED = STEPS.stat - STEPS.cont;
STORY.beats[2].headline = `Same 12 requests, *${SAVED} fewer steps*`;   // copy comes from the simulation, never typed by hand

const RATE = .16, A0 = -.7, B0 = 5.1, CELL = 28.6, GX = 200;
const queuePos = i => [122 + i * 76, 282];

function panel(t, y, h, title, jobs, start, total, id) {
  const now = (t - start) / RATE, top = y + 84, rowH = (h - 84 - 22) / SLOTS, bar = rowH - 14; let s = '';
  s += rect(80, y, 920, h, { r: 18, fill: C.panel, stroke: C.line });
  s += text(108, y + 54, title, { size: 32, w: 700 });
  const done = clamp(Math.floor(now), 0, total);
  s += text(972, y + 54, done < total ? `step ${done}` : `${total} steps`, { size: 34, w: 600, mono: true, a: 'end', fill: now >= total ? C.accent : C.ink });
  s += hatch('h' + id, C.accent);
  for (let k = 0; k < SLOTS; k++) {
    const ry = top + k * rowH;
    s += text(108, ry + bar/2 + 9, `Slot ${k+1}`, { size: 26, w: 600, fill: C.mute });
    s += rect(GX, ry, CELL * STEPS.stat, bar, { r: 8, fill: C.deep });
  }
  jobs.forEach((r, i) => {
    const ry = top + r.slot * rowH, x = GX + r.s * CELL, p = clamp(now - r.s, 0, r.n);
    if (r.end) { const idle = clamp(now - r.s - r.n, 0, r.end - r.s - r.n); s += rect(x + r.n * CELL + 2, ry + 2, idle * CELL - 4, bar - 4, { r: 6, fill: `url(#h${id})`, o: .75 }); }
    if (p > 0) s += rect(x + 2, ry + 2, p * CELL - 4, bar - 4, { r: 6, fill: i % 2 ? C.violet : C.blue }) +
      text(x + 9, ry + bar/2 + 9, `${i+1}`, { size: 26, w: 700, mono: true, fill: C.onColor, o: clamp(p - .6) });
  });
  return s;
}
function queue(t, jobs, start, y, h, appear) {                    // waiting requests, each flying to its slot
  const rowH = (h - 106) / SLOTS;
  return jobs.map((r, i) => {
    const go = start + r.s * RATE, p = seg(t, go - .42, go, E.io); if (t >= go) return '';
    const [qx, qy] = queuePos(i), tx = GX + r.s * CELL + 30, ty = y + 84 + r.slot * rowH + (rowH - 14)/2, pop = seg(t, appear + i * .03, appear + .3 + i * .03, E.back);
    return chip(lerp(qx, tx, p), lerp(qy, ty, p) - Math.sin(p * Math.PI) * 30, `${i+1}`, { size: 28, width: 62, h: 54, r: 12, s: pop, fill: i % 2 ? C.violet : C.blue, stroke: C.stage, ink: C.onColor });
  }).join('');
}
function scene(t) {
  const m = seg(t, 4.1, 4.75), hA = lerp(836, 408, m), yB = lerp(1230, 774, m);
  let s = text(84, 230, 'Waiting requests', { size: 27, w: 600, fill: C.mute });
  LEN.forEach((_, i) => { const [x, y] = queuePos(i); s += rect(x - 31, y - 27, 62, 54, { r: 12, stroke: C.line, dash: '6 7', sw: 2 }); });
  s += panel(t, 346, hA, 'Static batching', stat, A0, STEPS.stat, 'a');
  s += panel(t, yB, 408, 'Continuous batching', cont, B0, STEPS.cont, 'b');
  s += t < 4.1 ? queue(t, stat, A0, 346, hA, -1) : queue(t, cont, B0, yB, 408, 4.2);
  const q = seg(t, 8.5, 9.1, E.out);                             // the payoff: measure the gap
  if (q > 0) { const x1 = GX + STEPS.cont * CELL + 6, x2 = GX + STEPS.stat * CELL;
    s += rect(x1, 858, (x2 - x1) * q, 302, { r: 14, fill: C.accent }) + text((x1 + x2)/2, 1016, SAVED, { size: 110, w: 800, a: 'middle', fill: C.onColor, o: seg(t, 8.8, 9.1) }) +
      text((x1 + x2)/2, 1064, 'steps saved', { size: 34, w: 700, a: 'middle', fill: C.onColor, o: seg(t, 8.9, 9.2) }); }
  return s;
}
