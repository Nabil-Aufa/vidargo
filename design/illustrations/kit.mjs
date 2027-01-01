// The palette and the building blocks every Vidargo drawing is made of.
export const C = { ink: '#0B0C0A', deep: '#4C6100', strong: '#A3CB14', brand: '#C8F031', light: '#DDF77F', pale: '#F0FBCB', white: '#FFFFFF' };
export const EDGE = `var(--art-edge, ${C.ink})`;
export const DEPTH = [16, 20];
export const OUTLINE = 18;

export const n = (v) => +v.toFixed(1);
export const path = (pts) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
export const rotate = ([x, y], deg, [cx, cy]) => {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [x - cx, y - cy];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};

export const arc = (cx, cy, r, from, to, steps = 48) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
export const circle = (cx, cy, r) => arc(cx, cy, r, 0, 360, 72);
export const box = (x, y, w, h, r) => [
  ...arc(x + w - r, y + r, r, -90, 0, 10),
  ...arc(x + w - r, y + h - r, r, 0, 90, 10),
  ...arc(x + r, y + h - r, r, 90, 180, 10),
  ...arc(x + r, y + r, r, 180, 270, 10),
];

export function hull(points) {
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
export function solid(faces, side = C.deep, [dx, dy] = DEPTH, outline = OUTLINE) {
  const swept = faces.map((f) => path(hull([...f, ...f.map(([x, y]) => [x + dx, y + dy])]))).join('');
  return `<path d="${swept}" fill="${EDGE}" stroke="${EDGE}" stroke-width="${outline}" stroke-linejoin="round"/><path d="${swept}" fill="${side}"/>`;
}
export const face = (pts, fill, extra = '') => `<path d="${path(pts)}" fill="${fill}" ${extra}/>`;
export const line = (d, stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const play = (cx, cy, s, fill = C.ink) =>
  `<path d="M${n(cx - s * 0.42)} ${n(cy - s * 0.56)}L${n(cx + s * 0.6)} ${cy}L${n(cx - s * 0.42)} ${n(cy + s * 0.56)}Z" fill="${fill}" stroke="${fill}" stroke-width="${n(s * 0.24)}" stroke-linejoin="round"/>`;

/** A round hole that shows the thickness of the plate it is cut from. */
export const hole = (cx, cy, r, id) =>
  `<clipPath id="${id}"><circle cx="${n(cx)}" cy="${n(cy)}" r="${r}"/></clipPath><circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${C.deep}"/><circle cx="${n(cx + 11)}" cy="${n(cy + 14)}" r="${r}" fill="${C.ink}" clip-path="url(#${id})"/>`;
