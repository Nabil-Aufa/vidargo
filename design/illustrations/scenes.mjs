// Draws the pictures of the landing page. Run: node design/illustrations/scenes.mjs
// Same palette, sides and thick outline as the objects, but composed as whole scenes.
import { mkdirSync, writeFileSync } from 'node:fs';

import { arc, box, C, circle, face, line, n, path, play, solid } from './kit.mjs';

const OUT = new URL('../../fe/components/landing/scenes/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const RED = '#D9262F';
const WINE = '#7A0D16';
const SKY = '#9CC4FF';
const SKY_LIGHT = '#D3E5FF';
const GREY = '#D9DCCF';
const INK = C.ink;

/** A convex object with its side and outline. */
const object = (pts, fill, side = C.deep, depth = [14, 18], outline = 14) => solid([pts], side, depth, outline) + face(pts, fill);
/** The same for any path: the side is the path drawn again and again on its way back. */
function thick(d, fill, side = C.deep, [dx, dy] = [14, 18], outline = 14) {
  const steps = Array.from({ length: 9 }, (_, i) => `transform="translate(${n((dx * i) / 8)} ${n((dy * i) / 8)})"`);
  return (
    steps.map((t) => `<path d="${d}" ${t} fill="${INK}" stroke="${INK}" stroke-width="${outline}" stroke-linejoin="round"/>`).join('') +
    steps.map((t) => `<path d="${d}" ${t} fill="${side}"/>`).join('') +
    `<path d="${d}" fill="${fill}"/>`
  );
}
const group = (inner, transform, extra = '') => `<g transform="${transform}" ${extra}>${inner}</g>`;
const clip = (id, d, inner) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const coin = (x, y, r, tilt = 1) =>
  group(
    object(circle(0, 0, r), C.brand, C.deep, [r * 0.16, r * 0.2], 11) + dot(0, 0, n(r * 0.72), C.pale) + play(0, 0, r * 0.5),
    `translate(${x} ${y}) scale(${tilt} 1)`,
  );

// ---- The sneaker in the film -------------------------------------------------

/** About 200 wide, standing on y = 58. */
function sneaker(body = C.brand, side = C.deep) {
  const upper = 'M-90 38L-93 -22Q-92 -44 -70 -40Q-52 -28 -34 -40Q-20 -46 -12 -34Q6 -8 46 0Q92 8 95 38Z';
  const sole = path(box(-98, 32, 198, 27, 13));
  return (
    thick(upper, body, side, [9, 11], 12) +
    thick(sole, C.white, GREY, [9, 11], 12) +
    `<path d="M50 32Q54 4 76 9Q95 16 95 34Z" fill="${C.pale}"/>` +
    `<path d="M-90 32L-92 -8Q-66 -6 -62 32Z" fill="${C.strong}"/>` +
    line('M-46 24Q-14 22 10 -4', INK, 9) +
    [[-18, -26, 4, -38], [-4, -12, 16, -25], [12, -2, 30, -15]].map(([a, b, c, d]) => line(`M${a} ${b}L${c} ${d}`, C.white, 7)).join('') +
    line('M-80 46H80', GREY, 4)
  );
}

/** Twelve poses of one hop with a full turn in the air, as a 4 by 3 sheet. */
function flipbook() {
  const [w, h] = [340, 184];
  const POSES = [
    // x, lift, turn, width, height
    [-46, 0, 0, 1, 1],
    [-46, -10, 0, 1.12, 0.78],
    [-40, 4, -8, 1.16, 0.7],
    [-30, 30, -24, 0.94, 1.1],
    [-16, 44, -70, 1, 1],
    [-4, 50, -130, 1, 1],
    [8, 52, -195, 1, 1],
    [20, 48, -262, 1, 1],
    [32, 32, -322, 0.96, 1.06],
    [42, 4, -360, 1.14, 0.74],
    [44, -6, -360, 1.06, 0.9],
    [44, 0, -360, 1, 1],
  ];
  const cells = POSES.map(([x, lift, turn, sx, sy], i) => {
    const up = Math.max(0, lift);
    const cx = 170 + x;
    const ground = 156;
    const shadow = `<ellipse cx="${cx}" cy="${ground + 6}" rx="${n(66 - up * 0.4)}" ry="${n(12 - up * 0.07)}" fill="${C.strong}"/>`;
    const speed = lift > 24 ? [0, 1, 2].map((k) => line(`M${cx - 108 - k * 8} ${ground - 60 - up + k * 26}h${34 - k * 6}`, C.strong, 6)).join('') : '';
    const dust = i === 3 || i === 9 || i === 10 ? [-1, 1].map((k) => dot(cx + k * 88, ground - 4, 11, C.white) + dot(cx + k * 72, ground - 14, 7, C.white)).join('') : '';
    const art = group(group(sneaker(C.white, C.strong), 'scale(0.6)'), `translate(${cx} ${n(ground - 36 * sy - up)}) rotate(${turn}) scale(${sx} ${sy})`);
    const sky = `<path d="M0 156H${w}V${h}H0Z" fill="${C.light}"/>${dot(284, 44, 24, C.pale)}`;
    return group(clip(`c${i}`, `M0 0H${w}V${h}H0Z`, rect(0, 0, w, h, C.brand) + sky + shadow + speed + dust + art), `translate(${(i % 4) * w} ${Math.floor(i / 4) * h})`);
  });
  return [w * 4, h * 3, cells.join('')];
}

// ---- People and things -------------------------------------------------------

const SKIN = '#C4855F';
const SKIN_DARK = '#9A5C3E';
const HAIR = '#2B1A14';

/** Seen from the chest up. The origin is between the eyes. */
function creator() {
  const curls = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.86 + (i / 25) * 1.28);
    const r = 128 + (i % 3) * 12;
    curls.push([Math.cos(a) * r * 1.02, Math.sin(a) * r + 20, 40 + (i % 4) * 5]);
  }
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) curls.push([k * (138 - i * 4 + (i % 2) * 18), 30 + i * 32, 40 - i * 2]);
  const hair = (grow, fill) => curls.map(([x, y, r]) => dot(x, y, r + grow, fill)).join('') + `<ellipse cx="0" cy="0" rx="${134 + grow}" ry="${138 + grow}" fill="${fill}"/>`;
  const shine = curls.filter((_, i) => i % 3 === 1 && i < 24).map(([x, y, r]) => line(path(arc(x, y, r * 0.6, 200, 280, 10)).slice(0, -1), '#6B4636', 6)).join('');
  const body = 'M-64 176Q-170 196 -206 262Q-238 330 -246 520H246Q238 330 206 262Q170 196 64 176Z';
  return (
    hair(8, INK) +
    hair(0, HAIR) +
    thick(body, C.white, GREY, [10, 12], 14) +
    `<path d="M-46 96H46V186Q0 226 -46 186Z" fill="${SKIN_DARK}"/>` +
    `<path d="M-66 174L0 246L66 174L104 200L34 300L0 262L-34 300L-104 200Z" fill="${C.pale}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
    `<path d="M0 262V520" stroke="${INK}" stroke-width="9"/>` +
    [330, 400, 470].map((y) => dot(20, y, 7, INK)).join('') +
    `<path d="M-96 -20Q-100 -104 0 -106Q100 -104 96 -20Q96 60 46 104Q0 138 -46 104Q-96 60 -96 -20Z" fill="${SKIN}" stroke="${INK}" stroke-width="9"/>` +
    `<path d="M96 -20Q96 60 46 104Q20 124 0 124Q66 84 62 -6Q60 -60 40 -98Q98 -88 96 -20Z" fill="${SKIN_DARK}" opacity="0.55"/>` +
    // A fringe of curls over the forehead.
    [-78, -44, -6, 34, 72].map((x, i) => dot(x, -98 + Math.abs(i - 2) * 10, 32, HAIR)).join('') +
    line('M-62 -2Q-42 -24 -22 -2', INK, 10) +
    line('M22 -2Q42 -24 62 -2', INK, 10) +
    line('M-64 -36Q-44 -48 -22 -38', HAIR, 9) +
    line('M22 -38Q44 -48 64 -36', HAIR, 9) +
    line('M4 8Q14 30 -4 34', SKIN_DARK, 8) +
    `<path d="M-38 54Q0 66 38 54Q30 96 0 96Q-30 96 -38 54Z" fill="${WINE}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M-32 58Q0 68 32 58L28 70Q0 78 -28 70Z" fill="#fff"/>` +
    dot(-66, 38, 15, '#E39A78') +
    dot(66, 38, 15, '#B4694A') +
    shine
  );
}

const phone = (w, h, screen, id) => {
  const body = box(-w / 2, -h / 2, w, h, w * 0.14);
  const glass = path(box(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, w * 0.1));
  return object(body, INK, '#3A3D35', [16, 18], 14) + clip(id, glass, screen);
};

const WIDE = [900, 1100];

// 1. She films herself, lit by a ring light.
function filming() {
  const ring = `${dot(450, 430, 326, INK)}${dot(450, 430, 314, C.white)}${dot(450, 430, 250, INK)}${dot(450, 430, 239, C.light)}`;
  const arm = 'M640 1000Q720 900 712 760L704 690L786 680L800 760Q822 930 780 1100H620Z';
  const hand = `<path d="M700 700Q684 640 704 590Q716 574 728 594L732 634Q736 560 752 548Q770 544 770 572V630Q786 570 800 568Q818 572 812 604L804 650Q826 622 838 634Q846 648 826 676L790 714Z" fill="${SKIN}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>`;
  const mini = rect(-200, -200, 400, 400, C.light) + group(creator(), 'translate(0 -14) scale(0.36)') + dot(-52, -116, 11, RED);
  const stand = line('M214 1000L214 1100', INK, 30) + line('M214 1000L214 1100', '#3A3D35', 14);
  return [
    ...WIDE,
    rect(0, 0, 900, 1100, C.brand) +
      `<path d="M0 0H900V210L0 560Z" fill="${C.light}"/>` +
      line('M450 740V1100', INK, 34) +
      ring +
      group(creator(), 'translate(452 486) scale(1.16)') +
      thick(arm, C.white, GREY, [8, 10], 12) +
      hand +
      stand +
      group(phone(210, 372, mini, 'mini'), 'translate(214 826) rotate(-7)'),
  ];
}

// 2. The video on a phone, coins coming out of it.
function playing() {
  const screen =
    rect(-300, -500, 600, 1000, C.brand) +
    `<path d="M-300 190H300V500H-300Z" fill="${C.light}"/>` +
    dot(110, -210, 62, C.pale) +
    `<ellipse cx="0" cy="214" rx="130" ry="20" fill="${C.strong}"/>` +
    group(sneaker(C.white, C.strong), 'translate(-6 40) rotate(-24) scale(1.5)') +
    line('M-176 330H176', C.white, 14) +
    line('M-176 330H60', RED, 14) +
    dot(60, 330, 19, RED);
  const rays = Array.from({ length: 14 }, (_, i) => {
    const at = (deg, r) => [450 + Math.cos(deg) * r, 560 + Math.sin(deg) * r];
    const a = (i / 14) * Math.PI * 2;
    return face([[450, 560], at(a, 1000), at(a + 0.2, 1000)], '#1D201A');
  }).join('');
  return [
    ...WIDE,
    rect(0, 0, 900, 1100, INK) + rays + coin(150, 330, 74, 0.7) + group(phone(470, 850, screen, 'screen'), 'translate(450 560) rotate(8)') +
      coin(742, 250, 96) + coin(160, 800, 108) + coin(770, 830, 66, 0.55) + coin(610, 110, 48, 0.8),
  ];
}

// 3. A calendar whose last days are red, with money on them.
function calendar() {
  const days = [];
  for (let i = 0; i < 36; i++) {
    const [x, y] = [140 + (i % 6) * 106, 348 + Math.floor(i / 6) * 102];
    const late = i >= 30;
    days.push(`<path d="${path(box(x, y, 88, late ? 100 : 84, 16))}" fill="${late ? RED : i % 2 ? C.brand : C.light}"/>`);
    if (!late) days.push(line(`M${x + 26} ${y + 44}l14 14l24 -30`, INK, 9));
  }
  return [
    ...WIDE,
    rect(0, 0, 900, 1100, SKY_LIGHT) +
      `<path d="M0 760L900 380V1100H0Z" fill="${SKY}"/>` +
      object(box(92, 170, 716, 812, 40), C.white, GREY, [20, 26], 16) +
      `<path d="M92 300V210Q92 170 132 170H768Q808 170 808 210V300Z" fill="${INK}"/>` +
      [250, 450, 650].map((x) => object(box(x - 16, 120, 32, 110, 16), C.pale, C.strong, [8, 8], 12)).join('') +
      days.join('') +
      [0, 1, 2, 3, 4, 5].map((i) => coin(184 + i * 106, 910 - i * 3, 26 + i * 2)).join(''),
  ];
}

// 4. The same video on a billboard above the street.
function billboard() {
  const building = (x, y, w, fill, side, cols) =>
    object([[x, y], [x + w, y], [x + w, 1200], [x, 1200]], fill, side, [34, 20], 14) +
    Array.from({ length: 6 * cols }, (_, i) => {
      const gap = w / cols;
      return rect(n(x + (i % cols) * gap + gap * 0.2), y + 46 + Math.floor(i / cols) * 84, n(gap * 0.6), 48, i % 5 === 2 ? C.brand : INK, 'rx="6"');
    }).join('');
  const cloud = (x, y, k) => group(dot(0, 0, 44, '#fff') + dot(52, -22, 56, '#fff') + dot(112, 2, 42, '#fff') + rect(-10, 0, 130, 44, '#fff', 'rx="22"'), `translate(${x} ${y}) scale(${k})`);
  const board = [[120, 250], [800, 190], [800, 640], [120, 660]];
  const lamp = (x, y) => line(`M${x} ${y}v-46l40 -24`, INK, 14) + object(box(x + 22, y - 92, 66, 30, 12), C.pale, C.strong, [6, 8], 10);
  return [
    ...WIDE,
    rect(0, 0, 900, 1100, SKY) +
      `<path d="M0 0H900V330L0 700Z" fill="${SKY_LIGHT}" opacity="0.55"/>` +
      cloud(90, 130, 1) + cloud(640, 90, 0.8) +
      building(-60, 560, 260, C.white, GREY, 3) + building(690, 500, 280, C.pale, C.strong, 3) +
      building(190, 760, 500, C.white, GREY, 5) +
      line('M260 660V780M640 650V780', INK, 34) + line('M260 660V780M640 650V780', '#5C6054', 14) +
      object(board, C.brand, INK, [22, 26], 20) +
      clip('board', path(board), `<path d="M100 560L820 530V700H100Z" fill="${C.light}"/>` + dot(690, 300, 52, C.pale) + group(sneaker(C.white, C.strong), 'translate(430 410) rotate(-16) scale(2.2)')) +
      `<path d="${path(board)}" fill="none" stroke="${INK}" stroke-width="18" stroke-linejoin="round"/>` +
      group(dot(0, 0, 46, INK) + play(2, 0, 32, C.brand), 'translate(190 590)') +
      lamp(220, 262) + lamp(420, 244) + lamp(620, 226),
  ];
}

// 5. A shop that plays it in the window.
function shop() {
  const stripes = Array.from({ length: 8 }, (_, i) => {
    const x = 70 + i * 95;
    return `<path d="M${x} 290H${x + 95}V420Q${x + 47} 470 ${x} 420Z" fill="${i % 2 ? C.white : RED}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>`;
  }).join('');
  const shelf = (y, xs) => xs.map((x, i) => group(sneaker([C.brand, C.white, C.light][i % 3], C.strong), `translate(${x} ${y - 34}) scale(0.58)`)).join('') + object(box(520, y, 300, 22, 8), C.pale, C.strong, [8, 10], 10);
  const tv = (() => {
    const glass = box(140, 530, 320, 210, 18);
    return object(box(118, 508, 364, 254, 30), INK, '#3A3D35', [14, 18], 14) + clip('tv', path(glass), rect(100, 480, 400, 300, C.brand) + `<path d="M100 690H500V780H100Z" fill="${C.light}"/>` + group(sneaker(C.white, C.strong), 'translate(300 632) rotate(-10) scale(1.1)')) + dot(440, 722, 9, RED);
  })();
  return [
    ...WIDE,
    rect(0, 0, 900, 1100, C.light) + `<path d="M0 0H900V240L0 420Z" fill="${C.pale}"/>` +
      object([[50, 200], [850, 200], [850, 1010], [50, 1010]], C.white, GREY, [30, 24], 16) +
      rect(0, 1010, 900, 90, '#5C6054') + line('M0 1010H900', INK, 14) +
      `<path d="${path(box(92, 440, 752, 460, 20))}" fill="#1D2A14" stroke="${INK}" stroke-width="14"/>` +
      `<path d="M120 900L420 440H540L240 900Z" fill="#fff" opacity="0.1"/>` +
      tv + shelf(640, [590, 740]) + shelf(820, [600, 750]) +
      object(box(150, 800, 300, 100, 14), C.brand, C.deep, [10, 12], 12) + group(sneaker(C.white, C.strong), 'translate(296 752) scale(0.8)') +
      stripes + object(box(60, 210, 780, 84, 20), INK, '#3A3D35', [12, 12], 14) +
      [0, 1, 2].map((i) => dot(400 + i * 50, 252, 13, C.brand)).join(''),
  ];
}

// 6. The deposit waits in a safe, and most of it goes back.
function safe() {
  const bars = Array.from({ length: 4 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return line(`M${n(370 - Math.cos(a) * 104)} ${n(560 - Math.sin(a) * 104)}L${n(370 + Math.cos(a) * 104)} ${n(560 + Math.sin(a) * 104)}`, INK, 32) + line(`M${n(370 - Math.cos(a) * 100)} ${n(560 - Math.sin(a) * 100)}L${n(370 + Math.cos(a) * 100)} ${n(560 + Math.sin(a) * 100)}`, C.pale, 14);
  }).join('');
  const stack = (x, y, count) => Array.from({ length: count }, (_, i) => object(box(x, y - i * 34, 170, 30, 15), i % 2 ? C.brand : C.light, C.deep, [8, 8], 11)).join('');
  return [
    ...WIDE,
    rect(0, 0, 900, 1100, C.strong) + `<path d="M0 0H900V420L0 760Z" fill="${C.brand}"/>` + rect(0, 900, 900, 200, C.deep) + line('M0 900H900', INK, 14) +
      object(box(110, 250, 600, 640, 54), C.white, GREY, [54, 30], 18) +
      object(box(160, 302, 500, 536, 34), C.light, C.strong, [10, 12], 14) +
      bars + object(circle(370, 560, 62), C.brand, C.deep, [8, 10], 14) + play(370, 560, 32) +
      [360, 740].map((y) => object(box(622, y, 44, 80, 12), INK, '#3A3D35', [8, 8], 8)).join('') +
      object(box(150, 888, 90, 40, 10), INK, '#3A3D35', [8, 8], 8) + object(box(580, 888, 90, 40, 10), INK, '#3A3D35', [8, 8], 8) +
      stack(640, 1010, 6) + stack(480, 1040, 3) + coin(776, 742, 66, 0.86) + coin(250, 1000, 74),
  ];
}

// ---- The desk: everything on the page was on this screen ----------------------

/** Where the page goes, in the drawing's own units. Kept in step with desk.tsx. */
const SCREEN = [520, 176, 760, 470];
function desk() {
  const [sx, sy, sw, sh] = SCREEN;
  const poster = (x, y, w, h, turn, fill, art) => group(`<path d="${path(box(-w / 2 + 8, -h / 2 + 10, w, h, 4))}" fill="#000" opacity="0.35"/>` + `<path d="${path(box(-w / 2, -h / 2, w, h, 4))}" fill="${fill}" stroke="${INK}" stroke-width="9"/>` + art + rect(-22, -h / 2 - 12, 44, 22, C.pale, 'opacity="0.85"'), `translate(${x} ${y}) rotate(${turn})`);
  const reel = object(circle(0, 0, 92), C.pale, C.deep, [10, 12], 12) + dot(0, 0, 78, C.strong) + [0, 1, 2, 3, 4].map((i) => dot(Math.cos(i * 1.257 - 1.57) * 50, Math.sin(i * 1.257 - 1.57) * 50, 20, INK)).join('') + dot(0, 0, 24, INK) + play(0, 0, 14, C.brand);
  const V = (dx) => thick(`M${-90 + dx} -60H${-40 + dx}L${dx} 30L${20 + dx} -14H${70 + dx}L${20 + dx} 90H${-20 + dx}Z`, C.brand, C.deep, [8, 10], 10) + object([[34 + dx, -78], [84 + dx, -78], [70 + dx, -32], [14 + dx, -32]], RED, WINE, [8, 10], 10);
  const posters =
    poster(120, 130, 230, 290, -4, C.brand, group(reel, 'scale(0.9)')) +
    poster(360, 110, 200, 250, 3, '#F3F4EE', group(sneaker(C.brand), 'rotate(-18) scale(0.72)')) +
    poster(170, 420, 190, 220, 5, RED, play(0, 0, 66, '#fff')) +
    poster(392, 380, 180, 230, -5, SKY, coin(0, 0, 60)) +
    poster(700, 84, 260, 190, -2, '#3A3D35', group(sneaker(C.white, GREY), 'translate(0 10) scale(0.9)')) +
    poster(980, 76, 210, 200, 4, C.pale, V(4)) +
    poster(1230, 110, 200, 270, -3, C.strong, [0, 1, 2].map((i) => object([[-56 + i * 8, -96 + i * 70], [64 - i * 8, -96 + i * 70], [64 - i * 8, -46 + i * 70], [-56 + i * 8, -46 + i * 70]], C.white, INK, [6, 8], 9)).join('')) +
    poster(1470, 150, 230, 320, 3, C.brand, group(creator(), 'translate(0 -30) scale(0.5)')) +
    poster(1700, 110, 200, 240, -4, RED, group(reel, 'scale(0.76)')) +
    poster(1420, 470, 200, 200, -6, SKY_LIGHT, group(sneaker(RED, WINE), 'rotate(14) scale(0.7)')) +
    poster(1660, 410, 210, 250, 5, '#F3F4EE', V(4));
  const monitor =
    object(box(700, 740, 400, 70, 16), GREY, '#8F937F', [18, 18], 16) +
    object(box(640, 800, 520, 50, 20), C.pale, C.strong, [18, 18], 16) +
    object(box(sx - 74, sy - 70, sw + 148, sh + 172, 46), C.pale, '#AEB59A', [34, 26], 20) +
    `<path d="${path(box(sx - 34, sy - 32, sw + 68, sh + 64, 34))}" fill="#AEB59A" stroke="${INK}" stroke-width="12"/>` +
    `<path d="${path(box(sx, sy, sw, sh, 24))}" fill="${INK}"/>` +
    [0, 1, 2].map((i) => object(circle(sx + sw - 20 - i * 46, sy + sh + 66, 13), i ? GREY : C.brand, INK, [3, 4], 8)).join('') +
    [0, 1, 2, 3, 4, 5].map((i) => line(`M${sx + 10 + i * 22} ${sy + sh + 52}v28`, '#8F937F', 8)).join('');
  const keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) {
    const x = 560 + c * 45 - r * 9 + 4;
    keys.push(object(box(x, 912 + r * 34, 37, 24, 7), (r * 15 + c) % 11 === 3 ? C.brand : r === 3 && c > 3 && c < 10 ? C.white : GREY, INK, [2, 5], 6));
  }
  const keyboard = object([[540, 884], [1254, 884], [1276, 1062], [506, 1062]], C.pale, '#AEB59A', [10, 24], 18) + keys.join('');
  const speaker = (x, y) =>
    object(box(x, y, 230, 372, 20), '#6B4A2E', '#3E2817', [26, 20], 16) + object(box(x + 20, y + 20, 190, 332, 14), '#2A2C26', INK, [2, 2], 8) +
    [[108, 64], [248, 74]].map(([dy, r]) => dot(x + 115, y + dy, r, INK) + dot(x + 115, y + dy, r - 9, '#5C6054') + dot(x + 115, y + dy, r - 22, '#3A3D35') + dot(x + 115, y + dy, n(r * 0.34), C.brand)).join('');
  const books = [[C.brand, 0, 250], [RED, 16, 226], [C.white, 4, 240]].map(([f, dx, w], i) => object(box(70 + dx, 892 - i * 42, w, 38, 8), f, INK, [12, 10], 12)).join('');
  const mixer = object([[1360, 872], [1700, 850], [1740, 980], [1380, 1010]], '#3A3D35', INK, [12, 26], 16) +
    Array.from({ length: 8 }, (_, i) => line(`M${1398 + i * 40} ${n(896 - i * 2.6)}l6 82`, INK, 9) + object(box(1388 + i * 41, n(912 + ((i * 37) % 46) - i * 2), 26, 18, 5), i === 5 ? RED : C.brand, INK, [2, 4], 6)).join('');
  const photo = (x, y, turn, fill) => group(object(box(-80, -54, 160, 108, 6), '#fff', GREY, [4, 6], 9) + rect(-66, -40, 132, 74, fill) + group(sneaker(C.white, C.strong), 'scale(0.42)'), `translate(${x} ${y}) rotate(${turn})`);
  return [
    1800,
    1160,
    rect(0, 0, 1800, 1160, '#20241A') +
      Array.from({ length: 20 }, (_, i) => line(`M${i * 95} 0V760`, '#191C14', 5)).join('') +
      posters +
      `<path d="M0 760H1800V1160H0Z" fill="#4C6100"/><path d="M0 760H1800V800H0Z" fill="#3B4B00"/>` + line('M0 760H1800', INK, 16) +
      Array.from({ length: 9 }, (_, i) => line(`M${(i * 233) % 1700} ${850 + ((i * 71) % 280)}h${60 + ((i * 47) % 90)}`, '#5A7300', 7)).join('') +
      `<ellipse cx="910" cy="866" rx="420" ry="36" fill="#2A3600"/>` +
      speaker(180, 470) + speaker(1390, 462) + books + monitor + keyboard + mixer +
      photo(360, 1020, -12, C.brand) + photo(1370, 1090, 9, SKY),
  ];
}

const SCENES = { flipbook, filming, playing, calendar, billboard, shop, safe, desk };
for (const [name, draw] of Object.entries(SCENES)) {
  const [w, h, body] = draw();
  const size = name === 'flipbook' ? `width="${w * 1.5}" height="${h * 1.5}" ` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${size}viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${body}</svg>\n`;
  // The objects follow the page's theme, these pictures do not.
  writeFileSync(new URL(`${name}.svg`, OUT), svg.replace(/var\(--art-edge, (#[0-9A-F]+)\)/g, '$1'));
}
