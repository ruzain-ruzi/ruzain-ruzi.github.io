import * as THREE from 'three';
import { build, type Form, type Pulse } from './forms';

/**
 * One grid of dots that can show anything. Each frame:
 *  1. the current 3D form is rendered at one pixel per dot;
 *  2. a feedback pass eases every dot from what it shows now to that picture,
 *     so a change of mind halfway through a morph needs no special case;
 *  3. the dots are drawn as points on a flat, pixel-aligned grid, sized by
 *     darkness. They only leave the grid while a form is changing.
 */
const quad = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const settleShader = `varying vec2 vUv; uniform sampler2D now, next; uniform float dt, settle, snap;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){ vec4 a=texture2D(now,vUv), b=texture2D(next,vUv); float n=hash(floor(vUv*GRID))*.55+(vUv.x*.25+(1.-vUv.y)*.2);
  float own=clamp((settle*1.9-n)/.9,0.,1.), k=own<=0.?0.:1.-exp(-dt*mix(5.,26.,own)); k=max(k,snap);
  gl_FragColor=vec4(mix(a.rg,b.rg,k), b.a>.5?mix(a.b,b.b,k):a.b, 1.); }`;
const dotVertex = `uniform sampler2D now; uniform vec2 view, center, pointer; uniform float size, dpr, settle, push, time; varying float vSignal; varying float vAlpha;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){ vec4 s=texture2D(now,position.xy); float n=hash(floor(position.xy*GRID))*.55+(position.x*.25+(1.-position.y)*.2);
  float own=clamp((settle*1.9-n)/.9,0.,1.), loose=sin(own*3.14159); float r1=hash(position.xy*91.7)-.5, r2=hash(position.yx*57.3)-.5;
  vec3 p=vec3((position.xy-.5)*size,(s.b-.5)*size*.42*loose);
  p.xy+=vec2(r1,r2)*loose*size*.16; p.z+=loose*(r1+.4)*size*.5;
  vec2 d=p.xy-pointer; float R=size*.1, w=exp(-dot(d,d)/(R*R))*push; p.xy+=d/(length(d)+.001)*w*size*.022; p.z+=w*size*.05;
  float f=size*2.6/(size*2.6-p.z); vec2 q=center+vec2(p.x,p.y)*f;
  vSignal=clamp(s.g+smoothstep(.35,.9,w)*step(.05,s.r),0.,1.); float dark=clamp(s.r,0.,1.);
  float px=dark<.03?0.:size/GRID*1.16*sqrt(dark)*f*dpr; vAlpha=min(1.,px/1.4); 
  gl_PointSize=px<=0.?0.:max(px,1.4)+1.; gl_Position=px<=0.?vec4(2.,2.,2.,1.):vec4(q/view*2.,0.,1.); }`;
const dotFragment = `uniform vec3 ink, signal; varying float vSignal; varying float vAlpha; void main(){ float d=length(gl_PointCoord-.5); float e=fwidth(d); float a=(1.-smoothstep(.5-e*1.5,.5-e*.2,d))*vAlpha; if(a<.01) discard; gl_FragColor=vec4(mix(ink,signal,vSignal)*a,a); }`;

const triangle = new THREE.PlaneGeometry(2, 2);
export class Field {
  readonly grid: number; readonly pulse: Pulse = { waiting: 0, online: true, sent: 0 }; name = ''; frames = 0;
  private renderer: THREE.WebGLRenderer; private stage = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(28, 1, .5, 10); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private forms = new Map<string, Form>(); private form?: Form; private picture: THREE.WebGLRenderTarget; private states: THREE.WebGLRenderTarget[];
  private settler: THREE.ShaderMaterial; private dots: THREE.ShaderMaterial; private settleScene = new THREE.Scene(); private dotScene = new THREE.Scene();
  private time = 0; private lean = new THREE.Vector2(); private leanTo = new THREE.Vector2(); private pushTo = 0; private assets: { face: THREE.Texture }; private ratio: number; private slow = 0;

  constructor(private canvas: HTMLCanvasElement, face: HTMLImageElement, grid: number) {
    this.grid = grid; this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance', premultipliedAlpha: true });
    this.renderer.autoClear = false; this.renderer.setClearColor(0, 0); this.ratio = Math.min(devicePixelRatio, 2);
    const map = new THREE.Texture(face); map.colorSpace = THREE.NoColorSpace; map.needsUpdate = true; this.assets = { face: map };
    this.camera.position.z = 4.3; this.picture = new THREE.WebGLRenderTarget(grid, grid, { samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.states = [0, 1].map(() => new THREE.WebGLRenderTarget(grid, grid, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    const defines = { GRID: `${grid}.` };
    this.settler = new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader: settleShader, defines, depthTest: false, uniforms: { now: { value: null }, next: { value: this.picture.texture }, dt: { value: 0 }, settle: { value: 0 }, snap: { value: 0 } } });
    this.settleScene.add(new THREE.Mesh(triangle, this.settler));
    const cells = new Float32Array(grid * grid * 3); for (let i = 0; i < grid * grid; i++) { cells[i * 3] = (i % grid + .5) / grid; cells[i * 3 + 1] = (Math.floor(i / grid) + .5) / grid; }
    const points = new THREE.BufferGeometry(); points.setAttribute('position', new THREE.BufferAttribute(cells, 3));
    this.dots = new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, defines, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { now: { value: null }, view: { value: new THREE.Vector2(1, 1) }, center: { value: new THREE.Vector2() }, pointer: { value: new THREE.Vector2(1e5, 1e5) }, size: { value: 100 }, dpr: { value: 1 }, settle: { value: 0 }, push: { value: 0 }, time: { value: 0 }, ink: { value: new THREE.Vector3() }, signal: { value: new THREE.Vector3() } } });
    const cloud = new THREE.Points(points, this.dots); cloud.frustumCulled = false; this.dotScene.add(cloud); this.resize();
  }
  resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    this.dots.uniforms.view.value.set(w, h); this.dots.uniforms.dpr.value = this.ratio;
  }
  colours(ink: number[], signal: number[]): void { this.dots.uniforms.ink.value.fromArray(ink); this.dots.uniforms.signal.value.fromArray(signal); }
  show(name: string): void {
    if (name === this.name) return; this.name = name; let form = this.forms.get(name);
    if (!form) { form = build(name, this.assets); this.forms.set(name, form); }
    if (this.form) this.stage.remove(this.form.root); this.form = form; this.stage.add(form.root); this.settler.uniforms.settle.value = 0;
  }
  /** Centre in CSS pixels from the top left, and the side of the square the form fills. */
  place(x: number, y: number, size: number): void {
    const v = this.dots.uniforms.view.value as THREE.Vector2; if (this.name !== 'portrait') { const px = 1 / this.ratio, snap = (n: number): number => Math.round(n / px) * px; size = Math.max(px, snap(size / this.grid)) * this.grid; x = snap(x); y = snap(y); }
    (this.dots.uniforms.center.value as THREE.Vector2).set(x - v.x / 2, v.y / 2 - y); this.dots.uniforms.size.value = size;
  }
  point(x: number, y: number, on: boolean): void {
    const v = this.dots.uniforms.view.value as THREE.Vector2, c = this.dots.uniforms.center.value as THREE.Vector2; this.pushTo = on ? 1 : 0; if (!on) { this.leanTo.set(0, 0); return; }
    (this.dots.uniforms.pointer.value as THREE.Vector2).set(x - v.x / 2 - c.x, v.y / 2 - y - c.y); this.leanTo.set((x / v.x - .5) * .5, (y / v.y - .5) * .3);
  }
  /** Draws one frame. With `snap`, the dots jump straight to the finished form. */
  frame(dt: number, snap = false): void {
    if (!this.form) return; const step = Math.min(dt, .05); this.frames++;
    if (!snap) { this.time += step; if (dt < .2 && dt > .03) { if (++this.slow > 50 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.slow = 0; this.resize(); } } else this.slow = Math.max(0, this.slow - 1); }
    const u = this.dots.uniforms, s = this.settler.uniforms, ease = 1 - Math.exp(-step * 5); if (this.name === 'portrait') this.leanTo.set(0, 0); this.lean.lerp(this.leanTo, ease); u.push.value += (this.pushTo - u.push.value) * ease;
    s.settle.value = snap ? 1.2 : Math.min(1.2, s.settle.value + step / 1.15); s.dt.value = step; s.snap.value = snap ? 1 : 0; u.settle.value = s.settle.value; u.time.value = this.time;
    this.form.tick(snap ? 1.2 : this.time, this.pulse); this.stage.rotation.set(this.lean.y * .7, this.lean.x * .9, 0);
    const r = this.renderer; r.setRenderTarget(this.picture); r.clear(); r.render(this.stage, this.camera);
    s.now.value = this.states[0].texture; r.setRenderTarget(this.states[1]); r.render(this.settleScene, this.flat); this.states.reverse();
    u.now.value = this.states[0].texture; r.setRenderTarget(null); r.clear(); r.render(this.dotScene, this.flat);
  }
  get settled(): boolean { return this.settler.uniforms.settle.value >= 1.05; }
  clear(): void { this.renderer.setRenderTarget(null); this.renderer.clear(); }
}
