import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  Matrix4,
  QuadraticBezierCurve3,
  Quaternion,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bendY, curve1d, merge, smoothstep, surface } from "./lib/geometry";
import type { ModelDef } from "./lib/gltf";
import { knitNormal } from "./textures";

/**
 * Stride runner: a sneaker-like shoe (right foot, toe towards +x, lateral side +z).
 * The upper is a parametric surface over the footprint outline; the collar and lace
 * throat are carved out by shrinking the surface's vertical range near the heel.
 */

const FOOTPRINT = new CatmullRomCurve3(
  [
    [0.142, 0.002], [0.132, 0.03], [0.105, 0.046], [0.065, 0.051], [0.02, 0.044], [-0.03, 0.037],
    [-0.08, 0.036], [-0.118, 0.032], [-0.138, 0.016], [-0.142, -0.002], [-0.136, -0.02], [-0.112, -0.032],
    [-0.07, -0.031], [-0.025, -0.029], [0.02, -0.036], [0.07, -0.046], [0.112, -0.04], [0.136, -0.022],
  ].map(([x, z]) => new Vector3(x, 0, z)),
  true,
  "centripetal",
);

const SOLE_TOP = 0.03;
const height = curve1d([
  [-0.15, 0.072], [-0.06, 0.084], [0, 0.08], [0.06, 0.06], [0.11, 0.044], [0.15, 0.036],
]);
/** Fraction of the upper's height kept at each x: < 1 opens the collar and lace throat. */
const opening = (x: number) => 1 - 0.14 * smoothstep(0.075, -0.02, x) - 0.24 * smoothstep(-0.02, -0.075, x);

const wrap = (t: number) => ((t % 1) + 1) % 1;

function rawNormal(t: number, v: number) {
  const e = 1e-3;
  const du = upperPoint(t + e, v).sub(upperPoint(t - e, v));
  const dv = upperPoint(t, Math.min(1, v + e)).sub(upperPoint(t, Math.max(0, v - e)));
  return du.cross(dv).normalize();
}

/** t = 0.25 lies on the lateral (+z) side, so its outward normal must point towards +z. */
let inwardParametrisation: boolean | undefined;
function outwardSign() {
  inwardParametrisation ??= rawNormal(0.25, 0.3).z < 0;
  return inwardParametrisation ? -1 : 1;
}

function upperPoint(t: number, v: number, offset = 0): Vector3 {
  const p = FOOTPRINT.getPointAt(wrap(t)).multiplyScalar(0.97);
  const spineX = Math.min(0.118, Math.max(-0.115, p.x));
  const angle = v * opening(p.x) * (Math.PI / 2);
  const horizontal = Math.pow(Math.cos(angle), 0.7);
  const point = new Vector3(
    spineX + (p.x - spineX) * horizontal,
    SOLE_TOP + height(spineX) * Math.sin(angle),
    p.z * horizontal,
  );
  if (offset === 0) return point;
  return point.add(rawNormal(t, v).multiplyScalar(offset * outwardSign()));
}

function band(t0: number, t1: number, v1: number, offset: number, uvScale: [number, number]) {
  return surface((u, v) => upperPoint(t0 + (t1 - t0) * u, v * v1, offset), 96, 24, {
    uvScale,
    flip: outwardSign() < 0,
  });
}

function soleShape(scaleX: number, scaleZ: number) {
  const points = FOOTPRINT.getSpacedPoints(160).slice(0, -1);
  return new Shape(points.map((p) => new Vector2(p.x * scaleX, -p.z * scaleZ)));
}

function sole(depth: number, bevel: number, scale: [number, number], lift = 0) {
  const geometry = new ExtrudeGeometry(soleShape(...scale), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 1,
  });
  geometry.applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2));
  geometry.applyMatrix4(new Matrix4().makeTranslation(0, bevel + lift, 0));
  return geometry;
}

function trailSole() {
  const lugs = [];
  const shape = soleShape(0.98, 0.95);
  const outline = shape.getPoints();
  const inside = (x: number, z: number) => {
    let hit = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i];
      const b = outline[j];
      if (a.y > -z !== b.y > -z && x < ((b.x - a.x) * (-z - a.y)) / (b.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  };
  for (let x = -0.13; x <= 0.13; x += 0.02) {
    for (let z = -0.045; z <= 0.045; z += 0.018) {
      const offsetZ = z + (Math.round(x / 0.02) % 2 ? 0.009 : 0);
      if (!inside(x, offsetZ)) continue;
      lugs.push(new RoundedBoxGeometry(0.013, 0.009, 0.011, 2, 0.003).translate(x, 0.0045, offsetZ));
    }
  }
  return merge([sole(0.018, 0.004, [1, 1], 0.007), ...lugs]);
}

/** Toe spring: the front of the shoe curls up, the heel slightly less. */
const rocker = (x: number) => 2.4 * Math.max(0, x - 0.07) ** 2 + 3 * Math.max(0, -x - 0.1) ** 2;
const rockerSlope = (x: number) => 4.8 * Math.max(0, x - 0.07) - 6 * Math.max(0, -x - 0.1);

function collarCurve() {
  // The top row of the upper (v = 1) traces the collar, throat and toe ridge.
  // Keep only the part around the opening, where opening(x) < 1.
  const points: Vector3[] = [];
  for (let i = 0; i < 240; i++) {
    const t = i / 240;
    const x = FOOTPRINT.getPointAt(t).x * 0.97;
    if (opening(x) < 0.995) points.push(upperPoint(t, 1));
  }
  return new CatmullRomCurve3(points, true, "centripetal");
}

/** Columns of the footprint where the lace throat is at a given x, on each side. */
function throatPoints(x: number): [Vector3, Vector3] {
  let lateral = new Vector3();
  let medial = new Vector3();
  let bestL = Infinity;
  let bestM = Infinity;
  for (let i = 0; i < 400; i++) {
    const t = i / 400;
    const p = upperPoint(t, 1);
    const d = Math.abs(p.x - x);
    if (p.z > 0 && d < bestL) [bestL, lateral] = [d, p];
    if (p.z < 0 && d < bestM) [bestM, medial] = [d, p];
  }
  return [lateral, medial];
}

function laces() {
  const geometries = [];
  const eyelets = [];
  for (const x of [0.058, 0.038, 0.018, -0.002, -0.022]) {
    const [l, m] = throatPoints(x);
    const lift = new Vector3(0, 0.005, 0);
    const mid = l.clone().add(m).multiplyScalar(0.5).add(lift);
    geometries.push(new TubeGeometry(new QuadraticBezierCurve3(l.clone().add(lift), mid, m.clone().add(lift)), 16, 0.0022, 8));
    for (const p of [l, m]) {
      const ring = new TorusGeometry(0.0045, 0.0013, 8, 20);
      const side = p.z > 0 ? 1 : -1;
      const normal = new Vector3(0, 1, side * 0.6).normalize();
      ring.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal));
      ring.translate(p.x, p.y + 0.001, p.z + side * 0.004);
      eyelets.push(ring);
    }
  }
  return { laces: merge(geometries), eyelets: merge(eyelets) };
}

function tongue() {
  return surface(
    (u, v) => {
      const x = 0.078 - v * 0.15;
      const z = (u - 0.5) * 0.04;
      const y = SOLE_TOP + height(x) * 0.985 - 25 * z * z + 0.35 * Math.max(0, -0.035 - x) ** 1.2;
      return new Vector3(x, y, z);
    },
    12,
    32,
    { uvScale: [1, 3], flip: true },
  );
}

export function buildSneaker(): ModelDef {
  const upper = surface((u, v) => upperPoint(u, v), 240, 40, {
    wrapU: true,
    uvScale: [10, 3],
    flip: outwardSign() < 0,
  });
  const collar = new TubeGeometry(collarCurve(), 240, 0.0042, 10, true);
  const { laces: laceGeometry, eyelets } = laces();
  const heelTab = new RoundedBoxGeometry(0.006, 0.03, 0.022, 3, 0.0025).translate(-0.137, 0.076, 0);

  const bend = <T extends Parameters<typeof bendY>[0]>(g: T) => bendY(g, rocker, rockerSlope) as T;

  return {
    name: "StrideRunner",
    materials: {
      Knit: { color: "#ecebe6", roughness: 0.9, metalness: 0, normalMap: knitNormal(), doubleSided: true },
      Accent: { color: "#1d1d1f", roughness: 0.5, metalness: 0, doubleSided: true },
      Rubber: { color: "#f2f1ec", roughness: 0.7, metalness: 0 },
      Lace: { color: "#f4f4f2", roughness: 0.85, metalness: 0 },
      Metal: { color: "#b9bcc2", roughness: 0.3, metalness: 1 },
      Reflective: { color: "#d9dde3", roughness: 0.15, metalness: 0.8 },
    },
    nodes: [
      { name: "Upper", geometry: bend(upper), material: "Knit" },
      { name: "Tongue", geometry: bend(tongue()), material: "Knit" },
      { name: "Collar", geometry: bend(collar), material: "Accent" },
      { name: "Toe_Cap", geometry: bend(band(-0.12, 0.12, 0.5, 0.0016, [6, 2])), material: "Accent" },
      { name: "Heel_Counter", geometry: bend(band(0.4, 0.6, 0.62, 0.0016, [4, 2])), material: "Accent" },
      { name: "Laces", geometry: bend(laceGeometry), material: "Lace" },
      { name: "Eyelets", geometry: bend(eyelets), material: "Metal" },
      { name: "Heel_Tab", geometry: bend(heelTab), material: "Reflective" },
      { name: "Sole_Classic", geometry: bend(sole(0.024, 0.004, [1, 1])), material: "Rubber" },
      { name: "Sole_Chunky", geometry: bend(sole(0.022, 0.008, [1.03, 1.08])), material: "Rubber" },
      { name: "Sole_Trail", geometry: bend(trailSole()), material: "Rubber" },
    ],
  };
}
