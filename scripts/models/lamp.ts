import { CatmullRomCurve3, CylinderGeometry, LatheGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { merge, rod, type Vec3 } from "./lib/geometry";
import type { ModelDef } from "./lib/gltf";

/** Halo desk lamp: two-segment arm, three shades and three bases. Faces +x. */

const PIVOT: Vec3 = [-0.03, 0.032, 0];
const ELBOW: Vec3 = [-0.115, 0.34, 0];
const WRIST: Vec3 = [0.19, 0.25, 0];
const HEAD_TILT = 0.75; // radians; tips the shade opening forward

/** Builds a closed, 2 mm thick lathe from an outer profile (radius, y) running top to bottom. */
function shell(outer: [number, number][], thickness = 0.002) {
  const inner = [...outer].reverse().map(([r, y]) => [Math.max(0.0005, r - thickness), y + thickness * 0.5] as const);
  const profile = [[0.0005, outer[0][1]], ...outer, ...inner, [0.0005, inner[inner.length - 1][1]]];
  return new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 96);
}

function domeShade() {
  const outer: [number, number][] = [[0.016, 0.02], [0.016, 0]];
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * (Math.PI / 2);
    outer.push([Math.max(0.016, 0.095 * Math.sin(a)), -0.095 * (1 - Math.cos(a))]);
  }
  return shell(outer);
}

function coneShade() {
  return shell([[0.016, 0.02], [0.016, 0], [0.03, -0.005], [0.09, -0.13]]);
}

function cylinderShade() {
  return shell([[0.016, 0.02], [0.016, 0], [0.065, -0.004], [0.066, -0.01], [0.066, -0.13]]);
}

function roundBase() {
  const profile = [[0.0005, 0], [0.098, 0], [0.102, 0.006], [0.1, 0.02], [0.092, 0.03], [0.0005, 0.032]];
  return new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 96).translate(PIVOT[0], 0, 0);
}

function squareBase() {
  return new RoundedBoxGeometry(0.17, 0.032, 0.17, 4, 0.008).translate(PIVOT[0], 0.016, 0);
}

function clampBase() {
  const x = PIVOT[0];
  return merge([
    new RoundedBoxGeometry(0.07, 0.032, 0.06, 3, 0.006).translate(x, 0.016, 0),
    new RoundedBoxGeometry(0.02, 0.11, 0.05, 3, 0.005).translate(x - 0.045, -0.04, 0),
    new RoundedBoxGeometry(0.07, 0.016, 0.05, 3, 0.005).translate(x - 0.02, -0.088, 0),
    new CylinderGeometry(0.006, 0.006, 0.07, 16).translate(x + 0.005, -0.06, 0),
    new CylinderGeometry(0.016, 0.016, 0.008, 24).translate(x + 0.005, -0.098, 0),
  ]);
}

function joints() {
  const axle = (p: Vec3) => new CylinderGeometry(0.013, 0.013, 0.034, 24).rotateX(Math.PI / 2).translate(...p);
  return merge([axle(PIVOT), axle(ELBOW), axle(WRIST), new SphereGeometry(0.015, 24, 16).translate(...PIVOT)]);
}

function cable() {
  const points = [
    [PIVOT[0] - 0.01, 0.04, -0.012],
    [-0.08, 0.2, -0.016],
    [ELBOW[0] - 0.012, ELBOW[1] - 0.02, -0.016],
    [-0.02, 0.33, -0.016],
    [WRIST[0] - 0.02, WRIST[1] + 0.012, -0.012],
  ].map(([x, y, z]) => new Vector3(x, y, z));
  return new TubeGeometry(new CatmullRomCurve3(points), 80, 0.0028, 8);
}

/** Shades are modelled opening-down at the wrist and rotated as one head group. */
export const LAMP_HEAD = { position: WRIST, rotation: [0, 0, HEAD_TILT] as Vec3 };

export function buildLamp(): ModelDef {
  return {
    name: "HaloLamp",
    materials: {
      Brass: { color: "#c9a15b", roughness: 0.35, metalness: 1 },
      ShadePaint: { color: "#efeadf", roughness: 0.6, metalness: 0 },
      Bulb: { color: "#fff6e5", roughness: 0.2, metalness: 0, emissive: "#ffcf8a", emissiveStrength: 3 },
      Cable: { color: "#1a1a1a", roughness: 0.8, metalness: 0 },
      Knob: { color: "#2a2a2a", roughness: 0.45, metalness: 0.6 },
    },
    nodes: [
      { name: "Base_Round", geometry: roundBase(), material: "Brass" },
      { name: "Base_Square", geometry: squareBase(), material: "Brass" },
      { name: "Base_Clamp", geometry: clampBase(), material: "Brass" },
      { name: "Dimmer", geometry: new CylinderGeometry(0.011, 0.012, 0.014, 32).translate(PIVOT[0] + 0.06, 0.039, 0.03), material: "Knob" },
      { name: "Arm_Lower", geometry: rod(PIVOT, ELBOW, 0.0075), material: "Brass" },
      { name: "Arm_Upper", geometry: rod(ELBOW, WRIST, 0.0065), material: "Brass" },
      { name: "Joints", geometry: joints(), material: "Brass" },
      { name: "Cable", geometry: cable(), material: "Cable" },
      {
        name: "Head",
        position: LAMP_HEAD.position,
        rotation: LAMP_HEAD.rotation,
        children: [
          { name: "Shade_Dome", geometry: domeShade(), material: "ShadePaint" },
          { name: "Shade_Cone", geometry: coneShade(), material: "ShadePaint" },
          { name: "Shade_Cylinder", geometry: cylinderShade(), material: "ShadePaint" },
          { name: "Bulb", geometry: new SphereGeometry(0.024, 32, 20).translate(0, -0.045, 0), material: "Bulb" },
        ],
      },
    ],
  };
}
