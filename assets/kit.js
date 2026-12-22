// Explainer GIF kit. Every helper returns an SVG string. Every frame is a pure function of time t (seconds).
const W = 1080, H = 1350;
const STAGE = { x: 56, y: 176, w: 968, h: 1034 };           // the picture lives here; edges at 1024 and 1210
const THEMES = {
  graphite: { bg:'#15161A', stage:'#1B1D23', panel:'#262932', deep:'#111216', line:'#434958', ink:'#F4F1EA', mute:'#A3A8B5',
              accent:'#FFA24C', blue:'#6FB6FF', violet:'#C39BFF', green:'#62D6A4', red:'#FF7468', onColor:'#14151A' },
  paper:    { bg:'#EFEBE2', stage:'#FBF9F4', panel:'#FFFFFF', deep:'#E6E1D5', line:'#C2BBAB', ink:'#1E2026', mute:'#646772',
              accent:'#C8500A', blue:'#1F6FC4', violet:'#7443C4', green:'#167A52', red:'#C6362B', onColor:'#FFFFFF' },
};
let C = THEMES.graphite;
const WARN = new Set();

// ---------- time ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const E = {
  lin: p => p,
  out: p => 1 - Math.pow(1 - p, 3),                          // arrivals
  in: p => p * p * p,                                        // drops and exits
  io: p => p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2, // moves between two rests
  back: p => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2), // small overshoot, for things that pop
};
const seg = (t, a, b, ease = E.io) => ease(clamp((t - a) / (b - a)));   // 0 before a, 1 after b
const pulse = (t, at, len = .35) => { const p = (t - at) / len; return p < 0 || p > 1 ? 0 : Math.sin(p * Math.PI); };
const count = (t, a, b, from, to, ease = E.out) => Math.round(lerp(from, to, seg(t, a, b, ease)));
const keys = (t, list, ease = E.io) => {                     // list: [[time, value], ...]; holds between equal values
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t < list[i][0]) return lerp(list[i-1][1], list[i][1], seg(t, list[i-1][0], list[i][0], ease));
  return list[list.length - 1][1];
};

// ---------- drawing ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const paint = o => `fill="${o.fill ?? 'none'}"` + (o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 3}"` : '') +
  (o.dash ? ` stroke-dasharray="${o.dash}"` : '') + (o.o != null ? ` opacity="${o.o}"` : '') + (o.cap ? ` stroke-linecap="${o.cap}"` : '') + ' stroke-linejoin="round"';
const rect = (x, y, w, h, o = {}) => w <= 0 || h <= 0 ? '' : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(o.r ?? 10, w/2, h/2)}" ${paint(o)}/>`;
const circle = (x, y, r, o = {}) => `<circle cx="${x}" cy="${y}" r="${Math.max(0, r)}" ${paint(o)}/>`;
const path = (d, o = {}) => `<path d="${d}" ${paint(o)}/>`;
const line = (x1, y1, x2, y2, o = {}) => path(`M${x1} ${y1}L${x2} ${y2}`, { stroke: C.line, cap: 'round', ...o });
const g = (inner, o = {}) => `<g opacity="${o.o ?? 1}" transform="translate(${o.x ?? 0} ${o.y ?? 0}) rotate(${o.rot ?? 0} ${o.ox ?? 0} ${o.oy ?? 0}) translate(${o.ox ?? 0} ${o.oy ?? 0}) scale(${o.s ?? 1}) translate(${-(o.ox ?? 0)} ${-(o.oy ?? 0)})">${inner}</g>`;
const clip = (id, x, y, w, h, r, inner) => `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${r}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;

const _m = document.createElement('canvas').getContext('2d');
const font = o => `${o.w ?? 500} ${o.size ?? 28}px ${o.mono ? 'KitMono' : 'KitSans'}`;
const width = (s, o = {}) => { _m.font = font(o); return _m.measureText(s).width + (o.ls ?? 0) * String(s).length; };
// text: y is the baseline. o: size, w (weight), fill, a (start|middle|end), mono, o, ls. o.max shrinks to fit and warns below 24px.
const text = (x, y, s, o = {}) => {
  let size = o.size ?? 28;
  if (o.max) { const wd = width(s, o); if (wd > o.max) { size = size * o.max / wd; if (size < 24) WARN.add(`"${s}" shrank to ${size.toFixed(0)}px to fit; shorten it`); } }
  return `<text x="${x}" y="${y}" font-family="${o.mono ? 'KitMono' : 'KitSans'}" font-size="${size}" font-weight="${o.w ?? 500}" fill="${o.fill ?? C.ink}" text-anchor="${o.a ?? 'start'}" letter-spacing="${o.ls ?? 0}" opacity="${o.o ?? 1}">${esc(s)}</text>`;
};
// rich: *starred* words take o.hi (accent by default)
const rich = (x, y, s, o = {}) => {
  const plain = s.replace(/\*/g, ''); let size = o.size ?? 56;
  const wd = width(plain, { ...o, size }); if (o.max && wd > o.max) size *= o.max / wd;
  if (size < (o.min ?? 0)) WARN.add(`headline "${plain}" is too long; cut it to about 36 characters`);
  const parts = s.split('*').map((p, i) => `<tspan fill="${i % 2 ? (o.hi ?? C.accent) : (o.fill ?? C.ink)}">${esc(p)}</tspan>`).join('');
  return `<text xml:space="preserve" x="${x}" y="${y}" font-family="KitSans" font-size="${size}" font-weight="${o.w ?? 700}" letter-spacing="${o.ls ?? -.5}" text-anchor="${o.a ?? 'start'}" opacity="${o.o ?? 1}">${parts}</text>`;
};

// ---------- parts ----------
const hatch = (id, color, bg = 'none') => `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="${bg}"/><rect width="5" height="14" fill="${color}"/></pattern>`;
// chip: labelled token centred on x,y. Good for things that travel.
const chip = (x, y, label, o = {}) => {
  const size = o.size ?? 26, h = o.h ?? size * 1.75, w = o.width ?? width(label, { size, w: 600, mono: true }) + size * 1.1;
  return g(rect(-w/2, -h/2, w, h, { r: o.r ?? h/2, fill: o.fill ?? C.panel, stroke: o.stroke ?? C.line, sw: 3 }) +
    text(0, size * .35, label, { size, w: 600, mono: true, a: 'middle', fill: o.ink ?? C.ink }), { x, y, rot: o.rot, s: o.s, o: o.o });
};
// win: app window with a title bar. inner is drawn in page coordinates and clipped to the window body.
const win = (id, x, y, w, h, title, inner, o = {}) =>
  rect(x, y, w, h, { r: 18, fill: o.fill ?? C.panel }) + clip(id, x, y, w, h, 18, rect(x, y, w, 60, { r: 0, fill: o.bar ?? C.deep }) + inner) +
  [C.red, C.accent, C.green].map((c, i) => circle(x + 32 + i * 28, y + 30, 8, { fill: c })).join('') +
  text(x + w/2, y + 40, title, { size: 28, w: 600, a: 'middle' }) + rect(x, y, w, h, { r: 18, stroke: C.line });
// cursor: list of stops [{t, x, y, click}]. It arrives at time t. Clicks draw a ring and a small press.
const cursor = (t, stops, o = {}) => {
  const x = keys(t, stops.flatMap((s, i) => i ? [[s.t - (s.move ?? .6), stops[i-1].x], [s.t, s.x]] : [[s.t, s.x]]));
  const y = keys(t, stops.flatMap((s, i) => i ? [[s.t - (s.move ?? .6), stops[i-1].y], [s.t, s.y]] : [[s.t, s.y]]));
  let ring = '', press = 0;
  for (const s of stops) if (s.click) { const p = clamp((t - s.t) / .45); press = Math.max(press, pulse(t, s.t - .08, .24));
    if (p > 0 && p < 1) ring += circle(x, y, lerp(8, 54, E.out(p)), { stroke: C.accent, sw: 5, o: 1 - p }); }
  return ring + g(path('M0 0L0 46L12 36L20 54L29 50L21 33L36 32Z', { fill: C.ink, stroke: C.bg, sw: 4 }), { x, y, s: 1 - press * .18, o: o.o });
};
const check = (x, y, r, p = 1, color = C.green) => p <= 0 ? '' : g(circle(0, 0, r, { fill: color }) +
  path(`M${-r*.42} ${r*.02}L${-r*.1} ${r*.34}L${r*.45} ${-r*.32}`, { stroke: C.onColor, sw: r*.2, cap: 'round' }), { x, y, s: E.back(clamp(p)) });

// ---------- frame ----------
function chrome(t) {
  const S = STORY, b = S.beats; let i = 0; while (i + 1 < b.length && t >= b[i+1].at) i++;
  const p = i ? seg(t, b[i].at, b[i].at + .3, E.out) : 1;
  const hl = (s, o, dy) => rich(STAGE.x, 138 + dy, s, { size: 58, max: STAGE.w, min: 44, o });
  return text(STAGE.x, 66, S.eyebrow, { size: 27, w: 600, fill: C.mute }) +
    text(STAGE.x + STAGE.w, 66, S.note ?? BRAND.note, { size: 25, fill: C.mute, a: 'end' }) +
    hl(b[i].headline, p, (1 - p) * 18) +
    rect(STAGE.x, 1232, STAGE.w, 82, { r: 41, fill: C.panel }) +
    circle(W/2 - width(BRAND.footer, { size: 42, w: 700 })/2 - 30, 1273, 10, { fill: C.accent }) +
    text(W/2, 1288, BRAND.footer, { size: 42, w: 700, a: 'middle' });
}
const picture = t => rect(STAGE.x, STAGE.y, STAGE.w, STAGE.h, { r: 24, fill: C.stage }) + clip('stage', STAGE.x, STAGE.y, STAGE.w, STAGE.h, 24, scene(t));
const whole = t => rect(0, 0, W, H, { r: 0, fill: C.bg }) + chrome(t) + picture(t);
function renderAt(t) {
  const fade = STORY.loopFade ?? .4, p = clamp((t - (STORY.duration - fade)) / fade);   // the end melts into frame 0, so the loop has no jump
  document.getElementById('root').innerHTML = whole(t) + (p > 0 ? `<g opacity="${p}">${whole(0).replace(/id="/g, 'id="z').replace(/url\(#/g, 'url(#z')}</g>` : '');
}
const small = {};
function lint(t) {
  if (t > STORY.duration - (STORY.loopFade ?? .4)) return;
  for (const el of document.querySelectorAll('#root text')) {
    let o = 1; for (let n = el; n && n.id !== 'root'; n = n.parentElement) o *= +(n.getAttribute('opacity') ?? 1);
    if (o < .5) continue;
    const r = el.getBoundingClientRect(), k = Math.hypot(el.getCTM().a, el.getCTM().b), px = +el.getAttribute('font-size') * k, s = el.textContent;
    if (!r.width || r.bottom < STAGE.y && r.top > 180) continue;
    if (r.left < 20 || r.right > W - 20) WARN.add(`"${s}" runs off the side near t=${t.toFixed(1)}s`);
    if (px < 23.5 && (small[s] = (small[s] ?? 0) + 1) > 2) WARN.add(`"${s}" is ${px.toFixed(0)}px near t=${t.toFixed(1)}s; use 24px or more so a phone can show it`);
  }
}
