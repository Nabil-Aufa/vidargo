import { ease, mix } from './use-scroll';

/**
 * The film of the landing page, drawn with plain WebGL so no 3D library is
 * downloaded. A roll runs over the floor and leaves its film behind, one frame
 * for each day, while the camera follows it.
 */
export const TERM_DAYS = 30;
/** The day the video comes down in this example. */
export const LAST_DAY = 36;

const FRAME = 1.7;
const WIDTH = 1.28;
const THICKNESS = 0.07;
const CORE = 0.6;
/** Blank film before the first day, and dark film left on the roll at the end. */
const LEADER = 12;
const LENGTH = (LAST_DAY + 8) * FRAME;

// The way over the floor: right, back to the left, and right again.
const ROW = 15.4;
const TURN = 6.4;
const STEP = 0.05;
function heading(s: number) {
  if (s < 0) return (Math.PI / 2) * ease(-s, 0, 5);
  const wave = 0.16 * Math.sin(s * 0.45);
  return Math.PI * (ease(s, ROW, ROW + TURN) - ease(s, 2 * ROW + TURN, 2 * (ROW + TURN))) + wave;
}
const WAY = (() => {
  const points: { x: number; z: number; angle: number }[] = [];
  let [x, z] = [0, 0];
  const zero = Math.round(LEADER / STEP);
  for (let i = 0; i * STEP <= LEADER + LENGTH; i++) {
    const angle = heading(i * STEP - LEADER);
    points.push({ x, z, angle });
    x += Math.cos(angle) * STEP;
    z += Math.sin(angle) * STEP;
  }
  const start = points[zero]!;
  return points.map((p) => ({ ...p, x: p.x - start.x, z: p.z - start.z }));
})();

const SHADER_HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nuniform int part;';
const VERTEX = `${SHADER_HEAD}
layout(location=0) in vec3 at; layout(location=1) in vec2 along; layout(location=2) in vec3 facing;
uniform mat4 camera;
out vec2 film; out vec3 normal;
void main() {
  vec3 p = part == 1 ? vec3(at.x - 0.55 * at.y, 0.0, at.z + 0.4 * at.y) : at;
  gl_Position = camera * vec4(p, 1.0);
  film = along;
  normal = facing;
}`;

const FRAGMENT = `${SHADER_HEAD}
in vec2 film; in vec3 normal;
uniform sampler2D pictures; uniform float radius; uniform vec3 rim;
out vec4 color;
const vec3 INK = vec3(0.043, 0.047, 0.039), PALE = vec3(0.941, 0.984, 0.796), LIME = vec3(0.784, 0.941, 0.192), DEEP = vec3(0.39, 0.5, 0.0);
float box(vec2 p, vec2 half_, float r) {
  vec2 d = abs(p) - half_ + r;
  float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
  return 1.0 - smoothstep(-fwidth(e), fwidth(e), e);
}
float ring(float r, float at, float wide) {
  float e = abs(r - at) - wide;
  return 1.0 - smoothstep(-fwidth(e), fwidth(e), e);
}
void main() {
  if (part == 1) { color = vec4(0.0, 0.0, 0.0, 0.2); return; }
  vec3 n = normalize(normal);
  float light = dot(n, normalize(vec3(0.35, 0.8, 0.45))) > -0.1 ? 1.0 : 0.8;
  if (part == 2) {
    vec3 c = mix(PALE, LIME, ring(film.x, mix(${CORE}, radius, 0.5), 0.05));
    c = mix(c, INK, max(ring(film.x, radius, 0.055), ring(film.x, ${CORE}, 0.05)));
    color = vec4(mix(c, rim, ring(film.x, radius, 0.014)), 1.0);
    return;
  }
  if (part == 3) { color = vec4(DEEP * light, 1.0); return; }
  float day = floor(film.x / ${FRAME});
  vec2 at = vec2(fract(film.x / ${FRAME}), film.y);
  vec3 c = INK;
  float edge = min(at.y, 1.0 - at.y);
  float hole = (fract(film.x / 0.17) - 0.5) * 0.17;
  c = mix(c, PALE, box(vec2(hole, (edge - 0.085) * ${WIDTH}), vec2(0.048, 0.042), 0.014));
  float inside = box((at - 0.5) * vec2(${FRAME}, ${WIDTH}), vec2(0.805, 0.435), 0.05);
  // On the way back to the left the frames are turned, so they stay upright.
  float middle = (day + 0.5) * ${FRAME};
  if (middle > ${(ROW + TURN / 2).toFixed(1)} && middle < ${(2 * ROW + 1.5 * TURN).toFixed(1)}) at = 1.0 - at;
  // Frame by frame the shoe makes one hop, over twelve pictures.
  float cell = mod(day, 12.0);
  vec2 uv = (vec2(mod(cell, 4.0), floor(cell / 4.0)) + clamp(vec2((at.x - 0.0265) / 0.947, (0.84 - at.y) / 0.68), 0.008, 0.992)) / vec2(4.0, 3.0);
  vec3 picture = textureGrad(pictures, uv, dFdx(film) * vec2(0.14, 0.45), dFdy(film) * vec2(0.14, 0.45)).rgb;
  if (day >= ${TERM_DAYS}.0) {
    float l = dot(picture, vec3(0.3, 0.59, 0.11));
    picture = mix(mix(INK, vec3(0.85, 0.15, 0.18), smoothstep(0.08, 0.5, l)), vec3(1.0), smoothstep(0.25, 0.95, picture.b));
  }
  if (day >= ${LAST_DAY}.0) picture = vec3(0.13, 0.14, 0.12);
  if (day < 0.0) picture = mix(PALE, LIME, step(0.5, fract(film.x / 0.85 + film.y * 0.5)));
  c = mix(c, picture, inside);
  c = mix(c, rim, 1.0 - smoothstep(0.012, 0.012 + fwidth(edge), edge));
  color = vec4(c * light, 1.0);
}`;

// Where the camera is. `near` 1 follows the roll, 0 looks at the whole floor.
type View = [day: number, near: number, yaw: number, pitch: number, distance: number];
const VIEWS: View[] = [
  [-1, 1, 0.3, 0.6, 15],
  [0, 1, 0.1, 0.4, 9],
  [2, 1, -0.5, 0.3, 7],
  [9, 1, 0.45, 0.5, 8.5],
  [17, 1, -0.45, 0.32, 7],
  [25, 1, 0.5, 0.5, 8.5],
  [30.5, 1, 0.85, 0.2, 5.6],
  [34, 1, -0.5, 0.48, 7],
  [36, 0.75, -0.3, 0.7, 10],
  [39, 0, 0, 1.02, 1],
];
const FOV = 0.62;
const FLOOR = { x: 8.3, z: 4.1, wide: 23, deep: 10.5 };

type Vec = [number, number, number];
const unit = ([x, y, z]: Vec): Vec => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function lookFrom(eye: Vec, target: Vec, aspect: number, shift: number) {
  const back = unit([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const right = unit(cross([0, 1, 0], back));
  const up = cross(back, right);
  const zoom = 1 / Math.tan(FOV / 2);
  const [near, far] = [0.3, 140];
  const [a, b] = [(far + near) / (near - far), (2 * far * near) / (near - far)];
  const rows = [right, up, back].map((axis) => [...axis, -dot(axis, eye)]);
  const [r, u, k] = rows as [number[], number[], number[]];
  // Column by column, as WebGL wants it.
  return new Float32Array(
    [0, 1, 2, 3].flatMap((i) => [(r[i]! * zoom) / aspect - k[i]! * shift, u[i]! * zoom, k[i]! * a + (i === 3 ? b : 0), -k[i]!]),
  );
}

const FIELDS = 8;
const AROUND = 72;

export interface Film {
  /** `day` runs from -1 (the roll comes in) to LAST_DAY + 3 (the camera has pulled back). */
  draw(day: number, rim: number[]): void;
  resize(): void;
  free(): void;
}

/** Null where WebGL 2 is missing: the numbers on the page still tell the story. */
export function createFilm(canvas: HTMLCanvasElement, pictures: HTMLImageElement): Film | null {
  const gl = canvas.getContext('webgl2', { antialias: true, stencil: true, powerPreference: 'low-power' });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  function mesh(data: Float32Array, usage: number) {
    const array = gl!.createVertexArray();
    const buffer = gl!.createBuffer();
    gl!.bindVertexArray(array);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, usage);
    [[3, 0], [2, 12], [3, 20]].forEach(([size, offset], i) => {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, size!, gl!.FLOAT, false, FIELDS * 4, offset!);
    });
    return { array, buffer };
  }

  // The film on the floor never moves, so it is uploaded once.
  const laid = new Float32Array(WAY.length * 2 * FIELDS);
  WAY.forEach(({ x, z, angle }, i) => {
    for (const v of [0, 1]) {
      const side = (v - 0.5) * WIDTH;
      laid.set([x + Math.sin(angle) * side, 0, z - Math.cos(angle) * side, i * STEP - LEADER, v, 0, 1, 0], (i * 2 + v) * FIELDS);
    }
  });
  const floor = mesh(laid, gl.STATIC_DRAW);
  const strip = (AROUND + 1) * 2;
  const points = new Float32Array(strip * 4 * FIELDS);
  const roll = mesh(points, gl.DYNAMIC_DRAW);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pictures);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [camera, part, radius, rimColor] = ['camera', 'part', 'radius', 'rim'].map(uniform);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);

  /** The roll stands where the film ends: its outer turn, two sides and the core. */
  function build(index: number) {
    const { x, z, angle } = WAY[index]!;
    const s = index * STEP - LEADER;
    const outer = Math.sqrt(CORE ** 2 + ((LENGTH - s) * THICKNESS) / Math.PI);
    const ahead = WAY[Math.min(WAY.length - 1, index + 20)]!;
    const lean = (ahead.angle - angle) * 0.34;
    const [c, n] = [Math.cos(angle), Math.sin(angle)];
    const [lc, ls] = [Math.cos(lean), Math.sin(lean)];
    // From forward, up and sideways on the roll to the floor of the page.
    const turn = (f: number, y: number, w: number): Vec => [f * c + (w * lc + y * -ls) * n, y * lc + w * ls, f * n - (w * lc + y * -ls) * c];
    const put = (at: number, f: number, y: number, w: number, a: number, b: number, normal: Vec) => {
      const p = turn(f, y, w);
      const d = turn(...normal);
      points.set([x + p[0], Math.max(0.004, p[1]), z + p[2], a, b, ...d], at * FIELDS);
    };
    for (let i = 0; i <= AROUND; i++) {
      const a = (i / AROUND) * Math.PI * 2;
      const r = outer - (THICKNESS * i) / AROUND;
      const [sin, cos] = [Math.sin(a), Math.cos(a)];
      for (const v of [0, 1]) {
        const w = (v - 0.5) * WIDTH;
        put(i * 2 + v, r * sin, outer - r * cos, w, s + a * outer, v, [sin, -cos, 0]);
        for (const side of [0, 1]) {
          const q = v ? outer : CORE;
          put(strip * (1 + side) + i * 2 + v, q * sin, outer - q * cos, (side - 0.5) * WIDTH * 1.004, q, 0, [0, 0, side * 2 - 1]);
        }
        put(strip * 3 + i * 2 + v, CORE * sin, outer - CORE * cos, w, 0, v, [-sin, cos, 0]);
      }
    }
    return { x, z, s, outer };
  }

  /** Between two views the camera starts and stops softly. */
  function view(day: number, whole: number, tall: boolean) {
    const next = VIEWS.findIndex(([at]) => at > day);
    const i = next < 0 ? VIEWS.length - 2 : Math.max(0, next - 1);
    const from = VIEWS[i]!;
    const to = VIEWS[i + 1]!;
    const t = ease(day, from[0], to[0]);
    const [near, yaw, pitch, distance] = [1, 2, 3, 4].map((k) => {
      const value = (v: View) => {
        if (k === 4) return v[1] === 0 ? whole : v[4] * (tall ? 1.35 : 1);
        // A tall screen shows the whole floor from its end.
        return k === 2 && tall && v[1] === 0 ? -Math.PI / 2 : v[k]!;
      };
      return mix(value(from), value(to), t);
    });
    return { near: near!, yaw: yaw!, pitch: pitch!, distance: distance! };
  }

  return {
    resize() {
      const ratio = Math.min(devicePixelRatio, 1.75);
      const [width, height] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
      // A phone resizes the window whenever its address bar moves.
      if (width === canvas.width && height === canvas.height) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(day, rim) {
      const s = day < 0 ? LEADER * day : Math.min(day, LAST_DAY) * FRAME;
      const index = Math.round((s + LEADER) / STEP);
      const aspect = canvas.width / canvas.height;
      const tall = aspect < 0.9;
      const reach = 2 * Math.tan(FOV / 2);
      const whole = tall
        ? Math.max(FLOOR.deep / (reach * aspect), FLOOR.wide / reach) * 1.06
        : Math.max(FLOOR.wide / (reach * aspect), (FLOOR.deep * 1.7) / reach);
      const at = build(index);
      const { near, yaw, pitch, distance } = view(day, whole, tall);
      const target: Vec = [mix(FLOOR.x, at.x, near), near * at.outer * 0.9, mix(FLOOR.z, at.z, near)];
      const eye: Vec = [
        target[0] + distance * Math.sin(yaw) * Math.cos(pitch),
        target[1] + distance * Math.sin(pitch),
        target[2] + distance * Math.cos(yaw) * Math.cos(pitch),
      ];

      gl.uniformMatrix4fv(camera!, false, lookFrom(eye, target, aspect, tall ? 0 : near * 0.24));
      gl.uniform1f(radius!, at.outer);
      gl.uniform3fv(rimColor!, rim);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(floor.array);
      gl.uniform1i(part!, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (index + 1) * 2);

      gl.bindVertexArray(roll.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, roll.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
      // The stencil keeps overlapping shadows from adding up.
      gl.enable(gl.STENCIL_TEST);
      gl.enable(gl.BLEND);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.uniform1i(part!, 1);
      for (let i = 0; i < 4; i++) gl.drawArrays(gl.TRIANGLE_STRIP, strip * i, strip);
      gl.disable(gl.STENCIL_TEST);
      gl.disable(gl.BLEND);

      gl.enable(gl.DEPTH_TEST);
      [0, 2, 2, 3].forEach((kind, i) => {
        gl.uniform1i(part!, kind);
        gl.drawArrays(gl.TRIANGLE_STRIP, strip * i, strip);
      });
    },
    free: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
