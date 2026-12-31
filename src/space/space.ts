/**
 * The renderer. A poster is cut into flat pieces, and each piece hangs at its
 * own depth. Seen head on without perspective, depth is invisible and the
 * pieces read as one flat poster. From anywhere else they fall apart.
 *
 * Two things make that work:
 *  - `lens` bends the projection from none (0) to strong, so a page that looks
 *    printed can open into deep space without a cut;
 *  - each piece is a thin film. Its colour comes from the angle you see it at,
 *    as with dichroic glass: clear head on, saturated as it turns away. Films
 *    multiply over a light ground and add over a dark one, so they never need
 *    sorting.
 */
import type { Turn } from './turn';

export type Colour = readonly [number, number, number];
export interface Plate {
  /** Position from the middle of the poster, y down, in CSS pixels. */
  x: number; y: number; w: number; h: number;
  source: HTMLCanvasElement | HTMLImageElement;
  /** ink: a mask printed in one colour. film: coloured shapes. photo: an opaque cut-out. */
  kind: 'ink' | 'film' | 'photo';
  pieces: number;
  /** How far pieces may hang in front of or behind the poster. */
  depth: number;
  lift?: number; ink?: Colour;
  /** A part that must stay in one piece, at no depth. */
  keep?: readonly [number, number, number, number];
}
interface Loaded { plate: Plate; vao: WebGLVertexArrayObject; vertices: WebGLBuffer; texture: WebGLTexture; fans: { start: number; count: number; middle: readonly [number, number, number] }[]; count: number }
export interface Placement { turn: Turn; x: number; y: number; lens: number; fade: number; top: number; bottom: number }

type Point = readonly [number, number];
const random = (seed: number) => (): number => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const area = (p: Point[]): number => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;
const middle = (p: Point[]): Point => { const n = p.length; return [p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n]; };

/** Cuts a rectangle with straight lines, always through the largest piece left. */
function cut({ x, y, w, h, pieces, keep }: Plate, next: () => number): Point[][] {
  const out: Point[][] = [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]];
  for (let tries = 0; out.length < pieces && tries < pieces * 12; tries++) {
    let at = 0; for (let i = 1; i < out.length; i++) if (area(out[i]) * (.75 + next() * .5) > area(out[at])) at = i;
    const piece = out[at], [mx, my] = middle(piece);
    const xs = piece.map(p => p[0]), ys = piece.map(p => p[1]), across = Math.max(...xs) - Math.min(...xs), down = Math.max(...ys) - Math.min(...ys);
    // Cut across the long side, never quite straight.
    const angle = (across > down ? Math.PI / 2 : 0) + (next() - .5) * 1.5, nx = -Math.sin(angle), ny = Math.cos(angle);
    const shift = nx * (mx + (next() - .5) * across * .3) + ny * (my + (next() - .5) * down * .3), side = (p: Point): number => p[0] * nx + p[1] * ny - shift;
    if (keep) { const [a, b, c, d] = keep, ends = ([[a, b], [a + c, b], [a + c, b + d], [a, b + d]] as Point[]).map(side), over = Math.min(...xs) < a + c && Math.max(...xs) > a && Math.min(...ys) < b + d && Math.max(...ys) > b; if (over && Math.min(...ends) < 0 && Math.max(...ends) > 0) continue; }
    const one: Point[] = [], two: Point[] = [];
    piece.forEach((p, i) => { const q = piece[(i + 1) % piece.length], s = side(p), t = side(q); (s < 0 ? one : two).push(p); if (s < 0 !== t < 0) { const k = s / (s - t), m: Point = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; one.push(m); two.push(m); } });
    if (one.length > 2 && two.length > 2) out.splice(at, 1, one, two);
  }
  return out;
}

const vertex = `#version 300 es
precision highp float;
in vec3 at; in float edge; in float seed;
uniform vec4 turn; uniform vec2 centre, view; uniform float lens; uniform vec4 box;
out vec2 uv; out float rim, own, far; out vec3 eye; flat out vec3 normal;
vec3 spin(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  uv = (at.xy - box.xy) / box.zw; rim = edge; own = seed;
  vec3 v = spin(turn, vec3(at.x, -at.y, at.z)); normal = spin(turn, vec3(0., 0., 1.));
  float w = 1. - v.z * lens; eye = vec3(-v.xy * lens, w); far = v.z * lens;
  gl_Position = vec4((v.xy + centre * w) / (view * .5), w - .3, w);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv; in float rim, own, far; in vec3 eye; flat in vec3 normal;
uniform sampler2D art; uniform int kind; uniform float dark, fade, ratio, tall; uniform vec2 shore; uniform vec3 ink;
out vec4 colour;
// Interference in a thin film: some wavelengths pass, the rest are turned back.
vec3 film(float facing, float thick){
  float inside = sqrt(1. - (1. - facing * facing) / 2.1);
  return 1. - .84 * (.5 - .5 * cos(12.566 * 1.45 * thick * inside / vec3(645., 535., 450.)));
}
void main(){
  float facing = dot(normal, normalize(eye)); if (facing <= 0.) discard;
  // Almost edge on, a film is too thin to see. Outside its stage it dims, so text stays readable.
  float y = tall - gl_FragCoord.y / ratio, here = mix(.16, 1., smoothstep(shore.x - 46., shore.x + 10., y) * (1. - smoothstep(shore.y - 6., shore.y + 60., y)));
  float show = fade * here * smoothstep(.05, .16, facing);
  float away = 1. - facing, open = smoothstep(.0012, .3, away);
  vec3 glass = film(facing, mix(150., 330., own));
  vec4 print = texture(art, uv, clamp(abs(far) * open * 2.4, 0., 2.5));
  float line = (1. - smoothstep(.6, 1.9, rim)) * open;
  if (kind == 2) {
    // The portrait dissolves as it turns, before perspective can bend the face.
    vec3 seen = print.rgb * mix(vec3(1.), glass, open * .6); seen = mix(seen, seen * 1.25 + .06 * print.a, line);
    colour = vec4(seen, print.a) * fade * smoothstep(.72, .97, facing); return;
  }
  // Dark glass: a faint spectrum slides over the letters as the angle changes.
  float slide = own * 6.28 + normal.x * 34. + normal.y * 23. + uv.x * 2.6; vec3 hue = .5 + .5 * cos(slide + vec3(0., 2.1, 4.2));
  vec3 sheen = hue * (.05 + .3 * pow(.5 + .5 * sin(slide * .8 + uv.y * 2.4), 4.) + .4 * (1. - smoothstep(.2, 1.3, rim))) * (1. - open);
  vec3 pane = mix(vec3(1.), glass, open * .9);
  if (dark > .5) {
    vec3 lit = (1. - pane) * .34 + line * .5 * (1.2 - glass);
    lit += kind == 1 ? print.rgb * .95 : print.r * mix(vec3(1.), .35 + 1.1 * (1. - glass), open);
    colour = vec4(lit * show, 1.); return;
  }
  pane *= 1. - line * .35;
  vec3 printed = kind == 1 ? 1. - print.a + print.rgb : mix(vec3(1.), mix(ink + sheen, glass * glass * .62, open * .8), print.r);
  colour = vec4(mix(vec3(1.), pane * printed, show), 1.);
}`;
const backdrop = `#version 300 es
precision highp float;
uniform vec3 near, off; uniform vec2 light, view; out vec4 colour;
void main(){
  vec2 p = (gl_FragCoord.xy / view - light) * vec2(view.x / view.y, 1.) / max(1., view.x / view.y);
  float d = smoothstep(0., 1.05, length(p));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  colour = vec4(mix(near, off, d) + grain / 170., 1.);
}`;
const cover = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`;

export class Space {
  frames = 0; ratio = 1; private gl: WebGL2RenderingContext; private film; private ground; private empty; private wide = 1; private tall = 1;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl; this.film = this.program(vertex, fragment); this.ground = this.program(cover, backdrop); this.empty = gl.createVertexArray(); gl.enable(gl.BLEND); this.resize();
  }
  private program(vs: string, fs: string): { id: WebGLProgram; at: Record<string, WebGLUniformLocation> } {
    const gl = this.gl, id = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'Shader failed'); gl.attachShader(id, s); }
    ['at', 'edge', 'seed'].forEach((name, i) => gl.bindAttribLocation(id, i, name)); gl.linkProgram(id); if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id) ?? 'Link failed');
    const at: Record<string, WebGLUniformLocation> = {}; const n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number; for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(id, i); if (u) at[u.name] = gl.getUniformLocation(id, u.name)!; }
    return { id, at };
  }
  resize(limit = 2): void {
    this.wide = this.canvas.clientWidth || innerWidth; this.tall = this.canvas.clientHeight || innerHeight; this.ratio = Math.min(devicePixelRatio || 1, limit, Math.sqrt(6.5e6 / (this.wide * this.tall)));
    const w = Math.round(this.wide * this.ratio), h = Math.round(this.tall * this.ratio); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }
  /** Cuts a plate and sends it to the graphics card. */
  load(plate: Plate, seed: number): Loaded {
    const gl = this.gl, next = random(seed), data: number[] = [], fans: Loaded['fans'] = [], pieces = cut(plate, next), k = plate.keep;
    // Spread the depths evenly, then deal them out, so no two neighbours share one.
    const depths = pieces.map((_, i) => ((i + .5) / pieces.length * 2 - 1) * plate.depth); for (let i = depths.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [depths[i], depths[j]] = [depths[j], depths[i]]; }
    pieces.forEach((p, i) => {
      const [mx, my] = middle(p), held = k && p.some(q => q[0] < k[0] + k[2] / 2) && p.some(q => q[0] > k[0] + k[2] / 2) && p.some(q => q[1] < k[1] + k[3] / 2) && p.some(q => q[1] > k[1] + k[3] / 2), z = held ? 0 : depths[i] + (plate.lift ?? 0), own = next(), start = data.length / 5;
      p.forEach((a, j) => { const b = p[(j + 1) % p.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, high = Math.abs((b[0] - a[0]) * (a[1] - my) - (a[0] - mx) * (b[1] - a[1])) / long; data.push(mx, my, z, high, own, a[0], a[1], z, 0, own, b[0], b[1], z, 0, own); });
      fans.push({ start, count: data.length / 5 - start, middle: [mx, my, z] });
    });
    const vao = gl.createVertexArray(), vertices = gl.createBuffer(), texture = gl.createTexture(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vertices); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    ([[0, 3, 0], [1, 1, 12], [2, 1, 16]] as const).forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, o); }); gl.bindVertexArray(null);
    const mask = plate.kind === 'ink'; gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !mask);
    gl.texImage2D(gl.TEXTURE_2D, 0, mask ? gl.R8 : gl.RGBA8, mask ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, plate.source); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    return { plate, vao, vertices, texture, fans, count: data.length / 5 };
  }
  drop({ vao, vertices, texture }: Loaded): void { this.gl.deleteVertexArray(vao); this.gl.deleteBuffer(vertices); this.gl.deleteTexture(texture); }
  /** Paints the ground. `light` is where it is brightest, in fractions of the screen. */
  begin(near: Colour, off: Colour, light: Point): void {
    const { gl, ground } = this; this.frames++; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.blendFunc(gl.ONE, gl.ZERO); gl.useProgram(ground.id); gl.bindVertexArray(this.empty);
    gl.uniform3fv(ground.at.near, near); gl.uniform3fv(ground.at.off, off); gl.uniform2f(ground.at.light, light[0], 1 - light[1]); gl.uniform2f(ground.at.view, this.canvas.width, this.canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Draws plates of one kind of blending. Call with photos first, then the rest. */
  draw(plates: readonly Loaded[], place: Placement, dark: boolean, photos: boolean): void {
    const { gl, film } = this, u = film.at; gl.useProgram(film.id); gl.uniform4fv(u.turn, place.turn); gl.uniform2f(u.centre, place.x - this.wide / 2, this.tall / 2 - place.y); gl.uniform2f(u.view, this.wide, this.tall);
    gl.uniform1f(u.lens, place.lens); gl.uniform1f(u.dark, dark ? 1 : 0); gl.uniform1f(u.fade, place.fade); gl.uniform2f(u.shore, place.top, place.bottom); gl.uniform1f(u.ratio, this.ratio); gl.uniform1f(u.tall, this.tall);
    if (photos) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else if (dark) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    for (const { plate: p, vao, texture, fans, count } of plates) {
      if ((p.kind === 'photo') !== photos) continue;
      gl.uniform1i(u.kind, p.kind === 'ink' ? 0 : p.kind === 'film' ? 1 : 2); gl.uniform4f(u.box, p.x, p.y, p.w, p.h); gl.uniform3fv(u.ink, p.ink ?? [.045, .04, .075]); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindVertexArray(vao);
      if (!photos) { gl.drawArrays(gl.TRIANGLES, 0, count); continue; }
      // Opaque pieces do need sorting. There are only a few.
      const [x, y, z, w] = place.turn, deep = (m: readonly [number, number, number]): number => 2 * (x * z - w * y) * m[0] + 2 * (y * z + w * x) * -m[1] + (1 - 2 * (x * x + y * y)) * m[2];
      for (const f of [...fans].sort((a, b) => deep(a.middle) - deep(b.middle))) gl.drawArrays(gl.TRIANGLES, f.start, f.count);
    }
  }
}
export type { Loaded };
