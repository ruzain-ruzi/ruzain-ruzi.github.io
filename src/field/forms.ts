import * as THREE from 'three';

/**
 * The 3D objects the dot field shows. They are never seen directly: each one is
 * rendered very small, and the field reads darkness (red), signal colour
 * (green) and depth (blue) from that picture, one pixel per dot.
 */
export interface Pulse { waiting: number; online: boolean; sent: number }
export interface Form { root: THREE.Object3D; tick(t: number, pulse: Pulse): void }

const vertex = `varying vec3 vN; varying vec2 vUv; varying float vZ;
void main(){ vUv=uv; vec3 p=position; vec3 n=normal;
#ifdef USE_INSTANCING
  vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
#else
  vec4 w=modelMatrix*vec4(p,1.);
#endif
  vZ=w.z; vN=normalize(normalMatrix*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
const fragment = `varying vec3 vN; varying vec2 vUv; varying float vZ; uniform float dark; uniform float signal;
#ifdef MAP
uniform sampler2D map;
#endif
void main(){ float d=dark, s=signal;
#ifdef FACE
  vec3 f=texture2D(map,vUv).rgb; if(f.b<.5) discard; gl_FragColor=vec4(f.r,0.,clamp(vZ*.5+.5,0.,1.),1.); return;
#endif
#ifdef MAP
  vec4 m=texture2D(map,vUv); if(m.a<.4) discard; d=m.r; s=m.g;
  gl_FragColor=vec4(d,s,clamp(vZ*.5+.5,0.,1.),1.);
#else
  vec3 n=normalize(vN); float light=max(dot(n,normalize(vec3(-.45,.7,.6))),0.);
  float edge=pow(1.-abs(n.z),2.)*.3;
  gl_FragColor=vec4(clamp(d*(1.05-.72*light)+edge*(1.-d),0.,1.),s,clamp(vZ*.5+.5,0.,1.),1.);
#endif
}`;
const mat = (dark: number, signal = 0): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { dark: { value: dark }, signal: { value: signal } }, side: THREE.DoubleSide });
const mapped = (map: THREE.Texture, face = false): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, defines: face ? { MAP: '', FACE: '' } : { MAP: '' }, uniforms: { dark: { value: 1 }, signal: { value: 0 }, map: { value: map } }, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const group = (...items: THREE.Object3D[]): THREE.Group => new THREE.Group().add(...items);

function slab(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const b = Math.min(d * .3, .03); return new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -d / 2 + b);
}
const ink = (d: number, s = 0): string => `rgb(${Math.round(d * 255)},${Math.round(s * 255)},0)`;
/** Paints a texture where red is darkness and green is the signal colour. */
function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const el = document.createElement('canvas'); el.width = w; el.height = h; const c = el.getContext('2d')!; draw(c);
  const t = new THREE.CanvasTexture(el); t.anisotropy = 4; return t;
}
const bar = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, d: number, s = 0, r = 8): void => { c.fillStyle = ink(d, s); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const face = (c: CanvasRenderingContext2D, size: number, weight = 800): void => { c.font = `${weight} ${size}px "Mona Sans", Arial, sans-serif`; };
const tube = (points: number[][], r: number, m: THREE.Material, closed = false): THREE.Mesh => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), closed, 'catmullrom', .5), 90, r, 12, closed), m);
const sway = (o: THREE.Object3D, t: number, y = 0, x = 0, a = .35): void => { o.rotation.y = y + Math.sin(t * .55) * a; o.rotation.x = x + Math.sin(t * .4) * .06; };

const card = (): THREE.Group => group(mesh(slab(.98, .62, .035, .07), mat(.28)), mesh(new THREE.PlaneGeometry(.98, .13), mat(.9, 1), 0, .15, .024), mesh(new THREE.PlaneGeometry(.16, .12), mat(.75), -.31, -.06, .024), mesh(new THREE.PlaneGeometry(.44, .05), mat(.7), -.17, -.21, .024));
const waves = (): { g: THREE.Group; tick(t: number): void } => {
  const ms = [.2, .36, .52].map(r => mesh(new THREE.TorusGeometry(r, .032, 8, 40, 1.9).rotateZ(-.95), mat(.9, 1)));
  return { g: group(...ms), tick: t => ms.forEach((m, i) => { m.scale.setScalar(.9 + .12 * Math.sin(t * 3 - i)); (m.material as THREE.ShaderMaterial).uniforms.dark.value = .35 + .6 * Math.max(0, Math.sin(t * 3 - i * .9)); }) };
};
const terminalBody = (screen: THREE.Texture): THREE.Group => {
  const g = group(mesh(slab(1, 1.78, .3, .16), mat(1)), mesh(new THREE.PlaneGeometry(.8, .74), mapped(screen), 0, .37, .156));
  for (let i = 0; i < 12; i++) g.add(mesh(slab(.2, .13, .06, .04), mat(i === 11 ? .9 : .14, i === 11 ? 1 : 0), (i % 3 - 1) * .26, -.2 - Math.floor(i / 3) * .175, .17));
  return g;
};

const builders: Record<string, (assets: { face: THREE.Texture }) => Form> = {
  // Flat and still, so the photograph can take over from the dots without a jump.
  portrait: ({ face: map }) => ({ root: mesh(new THREE.PlaneGeometry(2.144 * 1083 / 1452, 2.144), mapped(map, true)), tick: () => {} }),
  braces: () => {
    const p = [[.3, .86], [.02, .8], [-.06, .55], [-.08, .2], [-.3, 0], [-.08, -.2], [-.06, -.55], [.02, -.8], [.3, -.86]];
    const a = tube(p, .085, mat(1)), b = a.clone(); a.position.x = -.48; b.position.x = .48; b.rotation.y = Math.PI;
    const caret = mesh(slab(.13, .62, .13, .03), mat(.95, 1)), g = group(a, b, caret);
    return { root: g, tick: t => { sway(g, t, 0, 0, .55); caret.visible = Math.sin(t * 4.5) > -.35; } };
  },
  phone: () => {
    const ui = paint(420, 880, c => { c.fillStyle = ink(.05); c.fillRect(0, 0, 420, 880); bar(c, 150, 22, 120, 30, .95, 0, 15); bar(c, 34, 92, 230, 44, .95); bar(c, 34, 160, 352, 250, .9, 1, 36); bar(c, 66, 330, 150, 34, .05); for (let i = 0; i < 3; i++) { bar(c, 34, 452 + i * 112, 78, 78, .75, 0, 20); bar(c, 138, 462 + i * 112, 220 - i * 34, 26, .8); bar(c, 138, 504 + i * 112, 140, 18, .4); } bar(c, 140, 836, 140, 14, .9, 0, 7); });
    const g = group(mesh(slab(.98, 1.94, .13, .17), mat(1)), mesh(new THREE.PlaneGeometry(.86, 1.82), mapped(ui), 0, 0, .071)); return { root: g, tick: t => sway(g, t, -.35, .08, .4) };
  },
  layers: () => {
    const ms = [1, .55, .2, .9].map((d, i) => mesh(slab(1.22, 1.22, .13, .12), mat(d, i === 3 ? 1 : 0))), inner = group(...ms), g = group(inner); inner.rotation.set(-1.05, 0, .78);
    return { root: g, tick: t => { ms.forEach((m, i) => { m.position.z = (i - 1.5) * (.4 + .06 * Math.sin(t * .9)); }); g.rotation.y = Math.sin(t * .5) * .35; } };
  },
  nodes: () => {
    const g = new THREE.Group(), core = group(...[-.28, 0, .28].map(y => mesh(new THREE.CylinderGeometry(.34, .34, .2, 40), mat(1), 0, y, 0))); g.add(core);
    const ends = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + .3; return new THREE.Vector3(Math.cos(a) * .86, Math.sin(i * 2.2) * .52, Math.sin(a) * .7); });
    const beads = ends.map(e => { const l = e.length(); const line = mesh(new THREE.CylinderGeometry(.017, .017, l, 6), mat(.7), e.x / 2, e.y / 2, e.z / 2); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().normalize()); g.add(line, mesh(new THREE.SphereGeometry(.13, 24, 16), mat(.85), e.x, e.y, e.z)); const b = mesh(new THREE.SphereGeometry(.07, 16, 12), mat(.95, 1)); g.add(b); return b; });
    return { root: g, tick: t => { g.rotation.set(.32, t * .3, 0); beads.forEach((b, i) => b.position.copy(ends[i]).multiplyScalar(i % 2 ? (t * .45 + i * .17) % 1 : 1 - (t * .45 + i * .17) % 1)); } };
  },
  terminal: () => {
    const ui = paint(400, 370, c => { c.fillStyle = ink(.04); c.fillRect(0, 0, 400, 370); face(c, 150); c.fillStyle = ink(1); c.textAlign = 'center'; c.fillText('PAY', 200, 235); });
    const body = terminalBody(ui), c = card(), w = waves(), g = group(body, c, w.g); body.position.set(-.3, -.05, 0); body.rotation.x = -.12; w.g.position.set(.22, .5, .3); g.scale.setScalar(.86);
    return { root: g, tick: t => { sway(g, t, .12, 0, .22); g.position.x = -.12; const k = .5 + .5 * Math.sin(t * 1.3); c.position.set(.62 - k * .12, .5 + k * .06, .34); c.rotation.set(-.1, -.5, .95); w.tick(t); } };
  },
  loop: () => {
    const pts = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, d = 1 + Math.sin(a) ** 2; return [.9 * Math.cos(a) / d, .98 * Math.sin(a) * Math.cos(a) / d, .13 * Math.sin(a)]; });
    const o = tube(pts, .095, mat(1), true), curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p as [number, number, number])), true), beads = [0, .06, .12].map((_, i) => mesh(new THREE.SphereGeometry(.165 - i * .015, 20, 14), mat(.95, 1))), g = group(o, ...beads);
    return { root: g, tick: t => { sway(g, t, 0, .1, .4); beads.forEach((b, i) => curve.getPointAt((t * .16 + 1 - i * .035) % 1, b.position)); } };
  },
  validator: () => {
    const ui = paint(400, 400, c => { c.fillStyle = ink(.04); c.fillRect(0, 0, 400, 400); c.strokeStyle = ink(.95, 1); c.lineWidth = 62; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(95, 215); c.lineTo(170, 290); c.lineTo(310, 120); c.stroke(); });
    const head = group(mesh(slab(1.02, 1.24, .26, .2), mat(1)), mesh(new THREE.PlaneGeometry(.78, .78), mapped(ui), 0, .12, .136), mesh(slab(.5, .07, .05, .03), mat(.12), 0, -.42, .13)), pole = mesh(new THREE.CylinderGeometry(.1, .1, 1, 24), mat(.8), 0, -.9, -.1), c = card(), w = waves(), g = group(head, pole, c, w.g); head.position.y = .22; head.rotation.x = -.1; w.g.position.set(.42, .34, .3);
    return { root: g, tick: t => { sway(g, t, .2, 0, .22); g.position.x = -.24; g.scale.setScalar(.88); const k = .5 + .5 * Math.sin(t * 1.3); c.position.set(.86 - k * .12, .3, .4); c.rotation.set(0, -.6, 1.25); w.tick(t); } };
  },
  receipt: () => {
    const ui = paint(400, 370, c => { c.fillStyle = ink(.04); c.fillRect(0, 0, 400, 370); bar(c, 40, 50, 320, 60, .9); bar(c, 40, 150, 200, 36, .55); bar(c, 40, 240, 320, 84, .95, 1, 24); });
    const slip = paint(300, 600, c => { c.fillStyle = ink(.1); c.fillRect(0, 0, 300, 600); for (let i = 0; i < 9; i++) bar(c, 34, 50 + i * 58, i % 3 === 0 ? 232 : 150 + (i * 37) % 60, 22, i === 3 ? .9 : .7, i === 3 ? 1 : 0, 4); });
    const body = terminalBody(ui), roll = mesh(new THREE.PlaneGeometry(.62, 1.1).translate(0, .55, 0), mapped(slip), 0, .8, 0), g = group(body, roll); body.position.y = -.22; roll.position.set(0, .62, -.02); roll.rotation.x = -.16; g.scale.setScalar(.88);
    return { root: g, tick: t => { sway(g, t, -.3, .05, .35); g.position.y = -.12; const k = Math.min(1, (t * .35) % 1.6); roll.scale.y = .12 + .62 * k; } };
  },
  board: () => {
    const rows: [string, string][] = [['ALUVA', '2'], ['KOCHI', '7'], ['MUNNAR', '12']];
    const ui = paint(960, 560, c => { c.fillStyle = ink(1); c.fillRect(0, 0, 960, 560); });
    let last = -1; const draw = (flip: number): void => { const c = (ui.image as HTMLCanvasElement).getContext('2d')!; c.fillStyle = ink(1); c.fillRect(0, 0, 960, 560); face(c, 128, 750); rows.forEach(([a, b], i) => { const y = 158 + i * 170; if (i === flip) bar(c, 24, y - 128, 912, 158, .1, 0, 20); c.fillStyle = ink(i === flip ? 1 : .02); c.textAlign = 'left'; c.fillText(a, 50, y); c.fillStyle = ink(.9, 1); c.textAlign = 'right'; c.fillText(b, 910, y); }); ui.needsUpdate = true; };
    const g = group(mesh(slab(1.98, 1.22, .12, .07), mat(1)), mesh(new THREE.PlaneGeometry(1.88, 1.1), mapped(ui), 0, 0, .066), mesh(slab(.1, .5, .08, .03), mat(.85), -.55, .82, -.02), mesh(slab(.1, .5, .08, .03), mat(.85), .55, .82, -.02));
    return { root: g, tick: t => { sway(g, t, .05, -.04, .3); const f = Math.floor(t / 1.8) % 4; if (f !== last) { last = f; draw(f); } } };
  },
  terrain: () => {
    const height = (x: number, y: number): number => .17 * Math.sin(x * 3.1 + 1) * Math.cos(y * 2.7) + .08 * Math.sin(x * 6 + y * 4.4);
    const map = paint(512, 512, c => { const im = c.createImageData(512, 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const h = height(i / 256 - 1, 1 - j / 256), v = Math.abs(((h * 15) % 1 + 1) % 1 - .5) * 2, k = (j * 512 + i) * 4; im.data[k] = v > .72 ? 215 : 30; im.data[k + 3] = 255; } c.putImageData(im, 0, 0); });
    const land = new THREE.PlaneGeometry(1.9, 1.9, 60, 60), pos = land.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, height(pos.getX(i) / .95, pos.getY(i) / .95)); land.computeVertexNormals();
    const spin = group(mesh(land, mapped(map))), hub = new THREE.Vector3(0, 0, height(0, 0) + .42), g = group(spin); spin.add(mesh(slab(.26, .26, .3, .04), mat(1), 0, 0, hub.z - .3));
    const movers: { c: THREE.QuadraticBezierCurve3; b: THREE.Mesh }[] = [];
    for (const [x, y] of [[-.7, .55], [.72, .5], [.55, -.68], [-.6, -.55]]) { const z = height(x / .95, y / .95), top = new THREE.Vector3(x, y, z + .3); const pin = mesh(new THREE.SphereGeometry(.095, 20, 14), mat(.95, 1), x, y, z + .3), stem = mesh(new THREE.CylinderGeometry(.018, .018, .3, 6).rotateX(Math.PI / 2), mat(1), x, y, z + .15); const c = new THREE.QuadraticBezierCurve3(top, new THREE.Vector3(x / 2, y / 2, .95), hub); const b = mesh(new THREE.SphereGeometry(.05, 12, 10), mat(1)); movers.push({ c, b }); spin.add(pin, stem, mesh(new THREE.TubeGeometry(c, 30, .013, 6), mat(.7)), b); }
    g.rotation.x = -1.02; g.position.y = -.18;
    return { root: g, tick: t => { spin.rotation.z = .5 + Math.sin(t * .25) * .5; movers.forEach((m, i) => m.c.getPoint((t * .35 + i * .25) % 1, m.b.position)); } };
  },
  link: () => {
    const ui = paint(300, 560, c => { c.fillStyle = ink(.05); c.fillRect(0, 0, 300, 560); bar(c, 40, 60, 220, 50, .85); bar(c, 40, 400, 220, 90, .95, 1, 26); });
    const phone = group(mesh(slab(.56, 1.06, .1, .1), mat(1)), mesh(new THREE.PlaneGeometry(.48, .98), mapped(ui), 0, 0, .056)); phone.position.x = -.68; phone.rotation.y = .3;
    const lamps = [.3, 0, -.3].map(y => mesh(new THREE.SphereGeometry(.045, 12, 10), mat(.1), .17, y, .22)), server = group(...[.3, 0, -.3].map(y => mesh(slab(.6, .26, .4, .05), mat(1), 0, y, 0)), ...lamps); server.position.x = .66; server.rotation.y = -.35;
    const wire = Array.from({ length: 7 }, (_, i) => mesh(new THREE.SphereGeometry(.024, 10, 8), mat(.8), -.3 + i * .1, 0, 0));
    const packets = Array.from({ length: 9 }, () => { const m = mesh(slab(.13, .13, .13, .03), mat(.95, 1)); m.visible = false; return m; }), fly = mesh(slab(.15, .15, .15, .03), mat(.95, 1)); fly.visible = false;
    const g = group(phone, server, ...wire, ...packets, fly); let seen = 0, start = -9;
    return { root: g, tick: (t, p) => {
      g.rotation.set(.06, Math.sin(t * .5) * .16, 0); if (p.sent !== seen) { seen = p.sent; start = t; } const f = (t - start) / .5; fly.visible = f >= 0 && f < 1; fly.position.set(-.34 + f * .7, Math.sin(f * Math.PI) * .12, .1);
      wire.forEach((w, i) => { w.visible = p.online || i < 2 || i > 4; }); lamps.forEach((l, i) => { const u = (l.material as THREE.ShaderMaterial).uniforms; u.dark.value = p.online ? .95 : .1; u.signal.value = p.online && Math.sin(t * 5 + i * 2) > -.4 ? 1 : 0; });
      packets.forEach((m, i) => { m.visible = i < p.waiting; m.position.set(-.86 + (i % 3) * .18, .68 + Math.floor(i / 3) * .17 + Math.sin(t * 2 + i) * .008, 0); });
    } };
  },
  404: () => { const g = figure('404'); return g; }
};
function figure(text: string): Form {
  const map = paint(1024, 512, c => { let size = 420; face(c, size, 850); const w = c.measureText(text).width; if (w > 980) { size *= 980 / w; face(c, size, 850); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink(1); c.fillText(text, 512, 270); });
  const signal = paint(1024, 512, c => { c.drawImage(map.image as HTMLCanvasElement, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = ink(.85, 1); c.fillRect(0, 0, 1024, 512); });
  // A stack of cut-outs gives the numeral its thickness.
  const g = group(...Array.from({ length: 9 }, (_, i) => mesh(new THREE.PlaneGeometry(2, 1), i === 8 ? mapped(map) : mapped(signal), 0, 0, -.16 + i * .02)));
  return { root: g, tick: t => { g.rotation.set(.05, Math.sin(t * .6) * .42, 0); } };
}
export function build(name: string, assets: { face: THREE.Texture }): Form { return name.startsWith('figure:') ? figure(name.slice(7)) : builders[name]?.(assets) ?? { root: new THREE.Group(), tick: () => {} }; }
