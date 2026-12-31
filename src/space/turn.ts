/** Rotations as quaternions [x, y, z, w]. x is right, y is up, z is towards the viewer. */
export type Turn = readonly [number, number, number, number];
export const still: Turn = [0, 0, 0, 1];
export const about = (x: number, y: number, z: number, angle: number): Turn => { const s = Math.sin(angle / 2); return [x * s, y * s, z * s, Math.cos(angle / 2)]; };
/** The turn that does b first, then a. */
export const join = (a: Turn, b: Turn): Turn => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
export const undo = (a: Turn): Turn => [-a[0], -a[1], -a[2], a[3]];
const dot = (a: Turn, b: Turn): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
/** The angle between two turns, in radians. */
export const apart = (a: Turn, b: Turn): number => 2 * Math.acos(Math.min(1, Math.abs(dot(a, b))));
export function between(a: Turn, b: Turn, t: number): Turn {
  let d = dot(a, b); const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
  const angle = Math.acos(d); if (angle < 1e-5) return b;
  const p = Math.sin((1 - t) * angle) / Math.sin(angle), q = s * Math.sin(t * angle) / Math.sin(angle);
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q];
}
/** How directly a poster that was built for view `face` looks at us from `view`. 1 is head on. */
export const facing = (view: Turn, face: Turn): number => { const q = join(view, undo(face)); return 1 - 2 * (q[0] * q[0] + q[1] * q[1]); };

const quarter = Math.PI / 2;
/**
 * The six sides of a cube, in an order where each is one quarter turn from the
 * next: right, up, right, up, right, up. The sixth turn leads back to the first.
 */
export const sides: Turn[] = [still];
for (let i = 0; i < 5; i++) sides.push(join(i % 2 ? about(1, 0, 0, quarter) : about(0, 1, 0, -quarter), sides[i]));
/** Four sides around an upright axis. */
export const around: Turn[] = [0, 1, 2, 3].map(i => about(0, 1, 0, -quarter * i));
