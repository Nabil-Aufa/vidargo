// Draws the Vidargo illustrations. Run: node design/illustrations/build.mjs
// Every object is a flat face, a side (the face swept along DEPTH) and one thick outline.
import { mkdirSync, writeFileSync } from 'node:fs';

const C = { ink: '#0B0C0A', deep: '#4C6100', strong: '#A3CB14', brand: '#C8F031', light: '#DDF77F', pale: '#F0FBCB', white: '#FFFFFF' };
const EDGE = `var(--art-edge, ${C.ink})`;
const DEPTH = [16, 20];
const OUTLINE = 18;

const n = (v) => +v.toFixed(1);
const path = (pts) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
const rotate = ([x, y], deg, [cx, cy]) => {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [x - cx, y - cy];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};

const arc = (cx, cy, r, from, to, steps = 48) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const circle = (cx, cy, r) => arc(cx, cy, r, 0, 360, 72);
const box = (x, y, w, h, r) => [
  ...arc(x + w - r, y + r, r, -90, 0, 10),
  ...arc(x + w - r, y + h - r, r, 0, 90, 10),
  ...arc(x + r, y + h - r, r, 90, 180, 10),
  ...arc(x + r, y + r, r, 180, 270, 10),
];

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && cross(out.at(-2), out.at(-1), q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/** Outline and sides for convex faces that belong to one object. */
function solid(faces, side = C.deep) {
  const swept = faces.map((f) => path(hull([...f, ...f.map(([x, y]) => [x + DEPTH[0], y + DEPTH[1]])]))).join('');
  return `<path d="${swept}" fill="${EDGE}" stroke="${EDGE}" stroke-width="${OUTLINE}" stroke-linejoin="round"/><path d="${swept}" fill="${side}"/>`;
}
const face = (pts, fill, extra = '') => `<path d="${path(pts)}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const play = (cx, cy, s, fill = C.ink) =>
  `<path d="M${n(cx - s * 0.42)} ${n(cy - s * 0.56)}L${n(cx + s * 0.6)} ${cy}L${n(cx - s * 0.42)} ${n(cy + s * 0.56)}Z" fill="${fill}" stroke="${fill}" stroke-width="${n(s * 0.24)}" stroke-linejoin="round"/>`;

/** A round hole that shows the thickness of the plate it is cut from. */
const hole = (cx, cy, r, id) =>
  `<clipPath id="${id}"><circle cx="${n(cx)}" cy="${n(cy)}" r="${r}"/></clipPath><circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${C.deep}"/><circle cx="${n(cx + 11)}" cy="${n(cy + 14)}" r="${r}" fill="${C.ink}" clip-path="url(#${id})"/>`;

// ---- Film reel -------------------------------------------------------------

const STRIP = 88;
const CURVES = [
  [[214, 346], [330, 346], [352, 436], [452, 424]],
  [[452, 424], [560, 411], [566, 312], [700, 332]],
];
function stripPoint(t) {
  const [a, b, c, d] = CURVES[t < 1 ? 0 : 1];
  const u = t < 1 ? t : t - 1;
  const v = 1 - u;
  const at = (i) => v ** 3 * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u ** 3 * d[i];
  const to = (i) => 3 * v * v * (b[i] - a[i]) + 6 * v * u * (c[i] - b[i]) + 3 * u * u * (d[i] - c[i]);
  const len = Math.hypot(to(0), to(1));
  return { p: [at(0), at(1)], normal: [-to(1) / len, to(0) / len] };
}
const TRACK = (() => {
  const out = [];
  let s = 0;
  let last;
  for (let i = 0; i <= 2000; i++) {
    const q = stripPoint((i / 2000) * 1.99999);
    if (last) s += Math.hypot(q.p[0] - last[0], q.p[1] - last[1]);
    last = q.p;
    out.push({ s, ...q });
  }
  return out;
})();
const along = (s) => TRACK.find((q) => q.s >= s) ?? TRACK.at(-1);
const offset = (s, o) => {
  const { p, normal } = along(s);
  return [p[0] + normal[0] * o, p[1] + normal[1] * o];
};
const patch = (s0, s1, o0, o1) => {
  const steps = Math.max(2, Math.ceil((s1 - s0) / 8));
  const at = (o) => Array.from({ length: steps + 1 }, (_, i) => offset(s0 + ((s1 - s0) * i) / steps, o));
  return [...at(o0), ...at(o1).reverse()];
};

function strip(length) {
  const h = STRIP / 2;
  const body = path(patch(0, length, -h, h));
  let out = `<path d="${body}" fill="${EDGE}" stroke="${EDGE}" stroke-width="${OUTLINE}" stroke-linejoin="round"/><path d="${body}" fill="${C.ink}"/>`;
  for (let s = 14; s + 12 < length; s += 25) {
    out += face(patch(s, s + 12, -h + 5, -h + 14), C.pale) + face(patch(s, s + 12, h - 14, h - 5), C.pale);
  }
  for (let s = 8, i = 0; s + 62 < length; s += 72, i++) {
    out += face(patch(s, s + 62, -h + 21, h - 21), i % 2 ? C.pale : C.brand);
  }
  return out;
}

function wheel(id) {
  const [cx, cy, r] = [214, 206, 184];
  const holes = Array.from({ length: 5 }, (_, i) => {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    return hole(cx + 104 * Math.cos(a), cy + 104 * Math.sin(a), 41, `${id}-hole-${i}`);
  }).join('');
  return {
    rim: `${solid([circle(cx, cy, r)])}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.pale}"/>`,
    disc: `<circle cx="${cx}" cy="${cy}" r="158" fill="${C.strong}"/>${holes}`,
    hub: `${line(path(arc(cx, cy, 171, 196, 250, 16)).slice(0, -1), C.white, 10)}<circle cx="${cx}" cy="${cy}" r="50" fill="${C.ink}"/><circle cx="${cx}" cy="${cy}" r="40" fill="${C.brand}"/>${play(cx, cy, 30)}`,
  };
}
/** Layers, back to front. The disc is its own layer so that spinning it costs no repaint. */
const reel = (id, length) => {
  const { rim, disc, hub } = wheel(id);
  return [['strip', strip(length)], ['rim', rim], ['disc', disc], ['hub', hub]];
};

// ---- Clapperboard: an offer waiting for a brand ----------------------------

function clapper(id) {
  const tilt = (pts) => pts.map((p) => rotate(p, -5, [240, 280]));
  const body = tilt(box(62, 208, 350, 222, 22));
  const low = tilt(box(62, 150, 350, 58, 12));
  const hinge = [84, 150];
  const top = tilt(box(62, 88, 350, 58, 12).map((p) => rotate(p, -19, hinge)));
  const stripes = (y, turn) =>
    [0, 1, 2, 3].map((i) => {
      const x = 92 + i * 92;
      const lean = turn ? 34 : -34;
      return face(tilt([[x, y], [x + 44, y], [x + 44 + lean, y + 58], [x + lean, y + 58]].map((p) => (turn ? rotate(p, -19, hinge) : p))), C.ink);
    }).join('');
  const clip = (key, pts, inner) => `<clipPath id="${id}-${key}"><path d="${path(pts)}"/></clipPath><g clip-path="url(#${id}-${key})">${inner}</g>`;
  const pin = tilt([[92, 178]])[0];
  const row = (y, x0, x1, color) => {
    const [a, b] = tilt([[x0, y], [x1, y]]);
    return line(`M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`, color, 16);
  };
  const [bx, by] = tilt([[322, 322]])[0];
  const [hx, hy] = tilt([hinge])[0];
  return `<g class="clap" style="transform-origin:${n(hx)}px ${n(hy)}px">${solid([top])}${face(top, C.white)}${clip('top', top, stripes(88, true))}</g>${solid([body, low])}${face(body, C.brand)}${face(low, C.white)}${clip('low', low, stripes(150, false))}<circle cx="${n(pin[0])}" cy="${n(pin[1])}" r="13" fill="${C.strong}" stroke="${C.ink}" stroke-width="6"/>${row(262, 102, 214, C.ink)}${row(308, 102, 188, C.strong)}${row(354, 102, 214, C.strong)}<circle cx="${n(bx)}" cy="${n(by)}" r="62" fill="${C.pale}" stroke="${C.ink}" stroke-width="10" stroke-dasharray="26 17.95" stroke-linecap="round"/>${play(n(bx), n(by), 40)}`;
}

// ---- Coin and padlock: the money is locked ---------------------------------

const coin = (cx, cy, r) =>
  `${solid([circle(cx, cy, r)])}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.brand}"/><circle cx="${cx}" cy="${cy}" r="${n(r * 0.74)}" fill="${C.pale}"/>${play(cx, cy, r * 0.5)}`;

function padlock(id) {
  const body = box(76, 196, 288, 226, 46);
  const shackle = 'M142 214V142A78 78 0 0 1 298 142V214';
  const ring = (stroke, width, extra = '') => `<path d="${shackle}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  const steps = [0, 0.25, 0.5, 0.75, 1].map((k) => `transform="translate(${DEPTH[0] * k} ${DEPTH[1] * k})"`);
  return `<g class="shackle">${steps.map((m) => ring(EDGE, 48 + OUTLINE, m)).join('')}${steps.map((m) => ring(C.deep, 48, m)).join('')}${ring(C.light, 48)}${line('M130 176V142A90 90 0 0 1 170 67', C.white, 9)}</g>${solid([body])}${face(body, C.pale)}<clipPath id="${id}-body"><path d="${path(body)}"/></clipPath><rect x="76" y="346" width="288" height="76" fill="${C.strong}" clip-path="url(#${id}-body)"/><circle cx="220" cy="300" r="58" fill="${C.ink}"/>${play(220, 300, 46, C.brand)}${line('M112 262V240A22 22 0 0 1 134 230', C.white, 10)}<g class="coin">${coin(372, 376, 66)}</g>`;
}

// ---- Hourglass: the contest window -----------------------------------------

function hourglass(id) {
  const top = [[118, 84], [342, 84], [342, 118], [250, 238], [210, 238], [118, 118]];
  const bottom = top.map(([x, y]) => [x, 476 - y]);
  const caps = [box(84, 36, 292, 54, 20), box(84, 386, 292, 54, 20)];
  const sand = (key, pts, y, h) => `<clipPath id="${id}-${key}"><path d="${path(pts)}"/></clipPath><rect x="80" y="${y}" width="300" height="${h}" fill="${C.strong}" clip-path="url(#${id}-${key})"/>`;
  return `${solid([...caps, top, bottom])}${face(top, C.pale)}${face(bottom, C.pale)}${sand('top', top, 150, 100)}<clipPath id="${id}-heap"><path d="${path(bottom)}"/></clipPath><path d="M80 400L160 352Q230 300 300 352L380 400Z" fill="${C.strong}" clip-path="url(#${id}-heap)"/><rect x="222" y="226" width="16" height="120" fill="${C.strong}"/>${line('M142 112V116L176 160', C.white, 10)}${caps.map((c) => face(c, C.brand)).join('')}${line('M108 60H200', C.white, 10)}${line('M108 410H200', C.white, 10)}`;
}

// ---- Gavel: the mediator decides -------------------------------------------

/** Drawn as it lands, flat on the block, then lifted around the hand. The strike animation undoes the lift. */
const GAVEL = { hand: [430, 235], lift: 28 };

function gavel() {
  const lift = (pts) => pts.map((p) => rotate(p, GAVEL.lift, GAVEL.hand));
  const head = lift(box(90, 150, 112, 170, 10));
  const left = lift(box(76, 140, 140, 42, 16));
  const right = lift(box(76, 288, 140, 42, 16));
  const handle = lift(box(190, 216, 250, 38, 18));
  const plate = box(28, 392, 236, 52, 18);
  const foot = box(56, 356, 180, 44, 14);
  const band = lift(box(90, 223, 112, 24, 0.1));
  const shine = lift([[108, 210], [108, 194]]);
  const segment = ([a, b], color, w) => line(`M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`, color, w);
  return `${solid([foot, plate])}${face(foot, C.strong)}${face(plate, C.pale)}<g class="hammer">${solid([handle])}${face(handle, C.light)}${solid([head, left, right])}${face(head, C.brand)}${face(band, C.ink)}${face(left, C.pale)}${face(right, C.pale)}${segment(shine, C.white, 10)}</g>`;
}

// ---- Split coin: each side gets its share ----------------------------------

function split(id) {
  const [cx, cy, r] = [226, 226, 186];
  const tilt = 14;
  const cut = 58;
  const half = Math.acos(cut / r) * (180 / Math.PI);
  const big = arc(cx, cy, r, tilt + half, tilt + 360 - half, 90);
  const small = arc(cx, cy, r, tilt - half, tilt + half, 60);
  const part = (key, pts, base, inner, dx, dy) =>
    `<g transform="translate(${dx} ${dy})">${solid([pts])}<clipPath id="${id}-${key}"><path d="${path(pts)}"/></clipPath><g clip-path="url(#${id}-${key})"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${base}"/><circle cx="${cx}" cy="${cy}" r="136" fill="${inner}"/>${key === 'big' ? play(cx - 30, cy, 84) : ''}</g>`;
  return `<g class="half-big">${part('big', big, C.brand, C.pale, -12, 0)}${line(path(arc(cx, cy, 161, 190, 238)).slice(0, -1), C.white, 11)}</g></g><g class="half-small">${part('small', small, C.strong, C.light, 50, 34)}</g></g>`;
}

// ---- Logo: a V whose right arm runs past the deadline ------------------------

const LOGO = { slope: 0.45, arm: 104, left: 24, top: 158, bottom: 408, red: '#D9262F', wine: '#7A0D16', glint: '#FFD9DA' };

/** Rounds the corners of a convex polygon. */
function rounded(pts, r) {
  return pts.flatMap((p, i) => {
    const toward = ([x, y]) => {
      const k = r / Math.hypot(x - p[0], y - p[1]);
      return [p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k];
    };
    const [a, b] = [toward(pts.at(i - 1)), toward(pts[(i + 1) % pts.length])];
    return Array.from({ length: 9 }, (_, j) => {
      const t = j / 8;
      return [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * p[k] + t * t * b[k]);
    });
  });
}

/** The small version leaves out the details that blur in a browser tab. */
function logo(small = false) {
  const { slope, arm, left, top, bottom } = LOGO;
  const leftEdge = (y) => left + slope * (y - top);
  const rightEdge = (y) => left + arm + slope * (2 * bottom - top - y);
  const piece = (x, y1, y2) => rounded([[x(y1), y1], [x(y1) + arm, y1], [x(y2) + arm, y2], [x(y2), y2]], 15);
  const inner = (y) => rightEdge(y) - arm;
  const arms = [piece(leftEdge, top, bottom), piece(inner, top, bottom)];
  const over = piece(inner, 34, 117);
  const details = `<clipPath id="logo-v">${arms.map((a) => `<path d="${path(a)}"/>`).join('')}</clipPath><path d="M0 326H460V460H0Z" fill="${C.strong}" clip-path="url(#logo-v)"/>${line(`M${n(leftEdge(182) + 16)} 182L${n(leftEdge(274) + 16)} 274`, C.white, 11)}`;
  const glint = line(`M${n(inner(34) + 21)} 54H${n(inner(34) + 50)}`, LOGO.glint, 10);
  return `${solid(arms)}${arms.map((a) => face(a, C.brand)).join('')}${small ? '' : details}${solid([over], LOGO.wine)}${face(over, LOGO.red)}${small ? '' : glint}`;
}

const DRAWINGS = {
  offer: ['Open offer', clapper('offer')],
  funded: ['Funded', padlock('funded')],
  term: ['In term', reel('term', 224)],
  overtime: ['Overtime', reel('overtime', 520)],
  contest: ['Contest window', hourglass('contest')],
  dispute: ['In dispute', gavel()],
  settled: ['Settled', split('settled')],
};

const svg = (body, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 460" overflow="visible" ${attrs}>${body}</svg>`;
const here = new URL('.', import.meta.url);
const layersOf = (body) => (Array.isArray(body) ? body : [['whole', body]]);
const flat = (body) => layersOf(body).map(([name, inner]) => `<g class="${name}">${inner}</g>`).join('');

// One module per drawing, so a page downloads only the ones it shows.
const modules = new URL('../../fe/components/art/', here);
mkdirSync(modules, { recursive: true });
for (const [name, [, body]] of Object.entries(DRAWINGS)) {
  writeFileSync(new URL(`${name}.svg`, here), `${svg(flat(body))}\n`);
  const html = layersOf(body)
    .map(([layer, inner]) => `<svg viewBox="0 0 460 460" class="${layer}">${inner}</svg>`)
    .join('');
  writeFileSync(
    new URL(`${name}.ts`, modules),
    `// Drawn by design/illustrations/build.mjs. Do not edit.\nexport default ${JSON.stringify(html)};\n`,
  );
}

const logoSvg = (small) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 18 426 426">${logo(small)}</svg>\n`;
writeFileSync(new URL('logo.svg', here), logoSvg(false));
writeFileSync(new URL('../../fe/app/icon.svg', here), logoSvg(true));

// Ids must stay unique when a drawing appears twice on one page.
const again = (body, tag) => body.replace(/(id="|url\(#)/g, `$1${tag}-`);
const sheet = (mode) =>
  `<section class="${mode}" id="${mode}"><h2>${mode === 'light' ? 'Light' : 'Dark'}</h2><div class="grid">${Object.entries(DRAWINGS)
    .map(([name, [label, body]]) => `<figure class="${name}">${svg(again(flat(body), mode), 'aria-hidden="true"')}<figcaption>${label}</figcaption></figure>`)
    .join('')}</div></section>`;
writeFileSync(
  new URL('preview.html', here),
  `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ilustrasi Vidargo</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@700&display=swap">
<style>
body{margin:0;font-family:'Funnel Display',sans-serif;font-weight:700}
section{padding:64px;background:#fff;color:#0B0C0A;overflow:hidden}
.dark{--art-edge:#fff;background:#0B0C0A;color:#fff}
h2{font-size:40px;margin:0 0 56px;letter-spacing:-1px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:64px 32px;grid-auto-flow:dense}
figure{margin:0;height:320px;border-radius:40px;background:#C8F031;color:#0B0C0A;position:relative}
figure svg{position:absolute;width:240px;left:28px;top:20px}
figcaption{position:absolute;left:28px;bottom:20px;font-size:22px}
.overtime{grid-column:span 2;margin-right:200px}.overtime svg{width:300px;top:-48px;left:12px}
.offer,.settled{background:#F3F4EE}.dark .offer,.dark .settled{background:#191B16;color:#fff}
@media (prefers-reduced-motion:no-preference){.disc{transform-origin:214px 206px}.term .disc{animation:s 14s linear infinite}.overtime .disc{animation:s 5s linear infinite}}
@keyframes s{to{transform:rotate(360deg)}}
</style>${sheet('light')}${sheet('dark')}</html>\n`,
);
