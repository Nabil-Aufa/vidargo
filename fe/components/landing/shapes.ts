import { mix } from './use-scroll';

/**
 * Four objects built from the same six parts, so one can turn into the next.
 * Every part is an outline with the same number of points and its own place in
 * depth. They are drawn flat, layer on layer, which gives the thick sides.
 */
type Point = [x: number, y: number];
interface Part {
  outline: Point[];
  fill: number[];
  /** Where the part starts in depth, and how thick it is. */
  z: number;
  thick: number;
}

const COUNT = 96;
const INK = '#0b0c0a';
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const [LIME, LIGHT, PALE, WHITE, DARK, ROSE] = ['#c8f031', '#ddf77f', '#f0fbcb', '#ffffff', INK, '#ffd9da'].map(rgb) as [number[], number[], number[], number[], number[], number[]];

/** The same number of points on every outline, clockwise from the top. */
function even(points: Point[]): Point[] {
  const middle = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / points.length) as Point;
  const area = points.reduce((sum, [x, y], i) => {
    const [a, b] = points[(i + 1) % points.length]!;
    return sum + x * b - a * y;
  }, 0);
  if (area < 0) points = [...points].reverse();
  const lengths = points.map(([x, y], i) => Math.hypot(points[(i + 1) % points.length]![0] - x, points[(i + 1) % points.length]![1] - y));
  const total = lengths.reduce((a, b) => a + b, 0);
  const out: Point[] = [];
  let [i, walked] = [0, 0];
  for (let k = 0; k < COUNT; k++) {
    const goal = (k / COUNT) * total;
    while (walked + lengths[i]! < goal) walked += lengths[i++]!;
    const t = (goal - walked) / lengths[i]!;
    const [from, to] = [points[i]!, points[(i + 1) % points.length]!];
    out.push([mix(from[0], to[0], t), mix(from[1], to[1], t)]);
  }
  const off = ([x, y]: Point) => Math.abs(Math.atan2(x - middle[0], middle[1] - y));
  const start = out.reduce((best, p, k) => (off(p) < off(out[best]!) ? k : best), 0);
  return [...out.slice(start), ...out.slice(0, start)];
}
const arc = (x: number, y: number, r: number, from: number, to: number): Point[] =>
  Array.from({ length: 41 }, (_, i) => {
    const a = (mix(from, to, i / 40) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
const disc = (x: number, y: number, r: number) => arc(x, y, r, 0, 351);
const box = (x: number, y: number, w: number, h: number, r: number) => [
  ...arc(x + r, y + r, r, 180, 270), ...arc(x + w - r, y + r, r, 270, 360), ...arc(x + w - r, y + h - r, r, 0, 90), ...arc(x + r, y + h - r, r, 90, 180),
];
const play = (x: number, y: number, r: number): Point[] => [[x - r * 0.62, y - r], [x + r, y], [x - r * 0.62, y + r]];
const part = (outline: Point[], fill: number[], z: number, thick: number): Part => ({ outline: even(outline), fill, z, thick });

const LOCK = [
  part([...arc(0, -34, 52, 180, 360), [52, 0], [29, 0], ...arc(0, -34, 29, 360, 180), [-29, 0], [-52, 0]], PALE, -9, 18),
  part(box(-76, -20, 152, 112, 20), LIME, -22, 44),
  part(disc(0, 36, 36), PALE, 22, 5),
  part(play(3, 36, 18), DARK, 27, 3),
  part(disc(72, 82, 31), LIGHT, 30, 12),
  part(play(74, 82, 13), DARK, 42, 2),
];
const COIN = [
  part(disc(-34, -34, 66), LIGHT, -58, 18),
  part(disc(0, 0, 84), LIME, -14, 28),
  part(disc(0, 0, 62), PALE, 14, 5),
  part(play(6, 0, 32), DARK, 19, 4),
  part(disc(80, 66, 27), LIGHT, 34, 12),
  part(play(82, 66, 11), DARK, 46, 2),
];
const GLASS = [
  part(box(-66, -104, 132, 26, 11), PALE, -26, 52),
  part([[-52, -78], [52, -78], [50, -48], [10, 0], [50, 48], [52, 78], [-52, 78], [-50, 48], [-10, 0], [-50, -48]], ROSE, -14, 28),
  part([[-30, -40], [30, -40], [4, -6], [-4, -6]], LIME, 14, 5),
  part([[0, 26], [34, 54], [38, 70], [-38, 70], [-34, 54]], LIME, 14, 5),
  part(box(-66, 78, 132, 26, 11), PALE, -26, 52),
  part(box(-3, -6, 6, 42, 3), LIME, 14, 4),
];
const SPLIT = [
  part([...arc(26, 12, 84, -75, 105)], WHITE, -14, 28),
  part([...arc(-14, -6, 88, 105, 285)], LIME, -14, 28),
  part([...arc(-14, -6, 64, 105, 285)], PALE, 14, 5),
  part([[-38, -38], [-6, -38 + 20], [-22, 26]].map(([x, y]) => [x! - 4, y!] as Point), DARK, 19, 4),
  part([...arc(26, 12, 61, -75, 105)], ROSE, 14, 5),
  part([[30, 2], [56, 14], [22, 36]], DARK, 19, 4),
];
export const SHAPES = [LOCK, COIN, GLASS, SPLIT];

/**
 * `at` runs from 0 to 3 and is a whole number when an object is complete. In
 * between, the object turns to its side and grows long in depth.
 */
export function drawShape(ctx: CanvasRenderingContext2D, at: number, size: number, x: number, y: number, lean: number, echo: string) {
  const from = Math.min(SHAPES.length - 2, Math.floor(at));
  const t = at - from;
  const between = Math.sin(t * Math.PI);
  const direction = from % 2 ? -1 : 1;
  const yaw = mix(direction * 0.5, -direction * 0.5, t) + direction * between * 0.95 + lean;
  const tilt = 0.3 - between * 0.12;
  const long = 1 + between * 4.2;
  const unit = (size / 240) * (1 + between * 0.12);
  const [wide, tall] = [Math.cos(yaw), Math.cos(tilt)];
  const [dx, dy] = [-Math.sin(yaw) * unit, Math.sin(tilt) * unit];

  const parts = SHAPES[from]!.map((a, i) => {
    const b = SHAPES[from + 1]![i]!;
    const path = new Path2D();
    a.outline.forEach(([px, py], k) => {
      const [qx, qy] = b.outline[k]!;
      path.lineTo(mix(px, qx, t), mix(py, qy, t));
    });
    path.closePath();
    const fill = a.fill.map((v, k) => mix(v, b.fill[k]!, t));
    return { path, fill, z: mix(a.z, b.z, t) * long, thick: mix(a.thick, b.thick, t) * long };
  }).sort((a, b) => a.z - b.z);

  // The outline of the object again and again, going back into the page.
  ctx.lineJoin = 'round';
  ctx.strokeStyle = echo;
  const body = parts.reduce((best, p) => (p.thick > best.thick ? p : best));
  for (let i = 7; i >= 1; i--) {
    const k = unit * (1 + i * 0.24 + ((at * 0.48) % 0.24));
    ctx.globalAlpha = 0.5 * (1 - i / 8);
    ctx.setTransform(k * wide, 0, 0, k * tall, x - dx * i * 16, y - dy * i * 26);
    ctx.lineWidth = 2 / unit;
    ctx.stroke(body.path);
  }
  ctx.globalAlpha = 1;

  for (const { path, fill, z, thick } of parts) {
    const layers = Math.max(2, Math.ceil(Math.hypot(dx, dy) * thick / 3));
    const layer = (i: number) => {
      const depth = z + (thick * i) / layers;
      ctx.setTransform(unit * wide, 0, 0, unit * tall, x + dx * depth, y + dy * depth);
    };
    const color = (k: number) => `rgb(${fill.map((v) => Math.round(v * k)).join(' ')})`;
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = Math.min(9, 4 + thick * 0.2);
    for (let i = 0; i <= layers; i++) {
      layer(i);
      ctx.stroke(path);
      ctx.fill(path);
    }
    ctx.fillStyle = color(0.55);
    for (let i = 0; i < layers; i++) {
      layer(i);
      ctx.fill(path);
    }
    layer(layers);
    ctx.fillStyle = color(1);
    ctx.fill(path);
  }
  ctx.resetTransform();
}
