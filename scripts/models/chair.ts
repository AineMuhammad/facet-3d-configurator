import { LatheGeometry, Matrix4, Vector2 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { merge, rod, scaleUvs, type Vec3 } from "./lib/geometry";
import type { ModelDef } from "./lib/gltf";
import { boucleNormal, oakColor } from "./textures";

/** Aurora lounge chair: upholstered seat on a wooden shell with three base styles. */

function box(w: number, h: number, d: number, radius: number, segments = 6) {
  return new RoundedBoxGeometry(w, h, d, segments, radius);
}

function splayedLeg(x: number, z: number) {
  return rod([x, 0.255, z], [x * 1.12, 0, z * 1.12], 0.022, 24, 0.013);
}

function hairpin(x: number, z: number) {
  const spread = 0.035;
  const foot: Vec3 = [x * 1.05, 0.004, z * 1.05];
  return merge([
    rod([x - spread, 0.245, z], foot, 0.0075, 16),
    rod([x + spread, 0.245, z], foot, 0.0075, 16),
  ]);
}

function swivelBase() {
  const profile = [
    [0.001, 0],
    [0.255, 0],
    [0.27, 0.008],
    [0.255, 0.02],
    [0.06, 0.03],
    [0.032, 0.05],
    [0.032, 0.215],
    [0.15, 0.228],
    [0.155, 0.245],
    [0.001, 0.245],
  ].map(([r, y]) => new Vector2(r, y));
  return new LatheGeometry(profile, 64);
}

export function buildChair(): ModelDef {
  const legPositions: [number, number][] = [
    [0.27, 0.25],
    [-0.27, 0.25],
    [0.27, -0.25],
    [-0.27, -0.25],
  ];
  const tilt = (deg: number) => new Matrix4().makeRotationX((-deg * Math.PI) / 180);

  const back = box(0.74, 0.52, 0.09, 0.04).applyMatrix4(tilt(10));
  const backCushion = box(0.56, 0.42, 0.13, 0.06, 8).applyMatrix4(tilt(12));
  const pillow = box(0.4, 0.2, 0.1, 0.05, 8).applyMatrix4(tilt(14));

  return {
    name: "AuroraChair",
    materials: {
      Fabric: { color: "#d8cbb4", roughness: 0.95, metalness: 0, normalMap: boucleNormal() },
      Oak: { color: "#ffffff", roughness: 0.55, metalness: 0, map: oakColor() },
      Steel: { color: "#1e1e20", roughness: 0.4, metalness: 0.9 },
    },
    nodes: [
      {
        name: "Shell",
        children: [
          { name: "Shell_Base", geometry: scaleUvs(box(0.74, 0.1, 0.7, 0.035), 1.5), material: "Oak", position: [0, 0.3, 0] },
          { name: "Shell_Back", geometry: scaleUvs(back, 1.5), material: "Oak", position: [0, 0.6, -0.315] },
          { name: "Shell_Arm_L", geometry: scaleUvs(box(0.08, 0.26, 0.66, 0.035), 1.5), material: "Oak", position: [-0.33, 0.46, -0.01] },
          { name: "Shell_Arm_R", geometry: scaleUvs(box(0.08, 0.26, 0.66, 0.035), 1.5), material: "Oak", position: [0.33, 0.46, -0.01] },
        ],
      },
      { name: "Cushion_Seat", geometry: scaleUvs(box(0.56, 0.13, 0.6, 0.055, 8), 3), material: "Fabric", position: [0, 0.41, 0.03] },
      { name: "Cushion_Back", geometry: scaleUvs(backCushion, 3), material: "Fabric", position: [0, 0.66, -0.235] },
      { name: "Pillow", geometry: scaleUvs(pillow, 3), material: "Fabric", position: [0, 0.6, -0.14] },
      { name: "Legs_Oak", geometry: scaleUvs(merge(legPositions.map(([x, z]) => splayedLeg(x, z))), 1, 0.4), material: "Oak" },
      { name: "Legs_Steel", geometry: merge(legPositions.map(([x, z]) => hairpin(x, z))), material: "Steel" },
      { name: "Base_Swivel", geometry: swivelBase(), material: "Steel" },
    ],
  };
}
