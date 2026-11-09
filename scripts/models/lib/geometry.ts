import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Vec3 = [number, number, number];

/** Cylinder (optionally tapered towards `to`) spanning two points. */
export function rod(from: Vec3, to: Vec3, radius: number, radialSegments = 24, toRadius = radius) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const dir = b.clone().sub(a);
  const geometry = new CylinderGeometry(toRadius, radius, dir.length(), radialSegments, 1);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize());
  geometry.applyMatrix4(new Matrix4().compose(a.add(b).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
  return geometry;
}

export function merge(geometries: BufferGeometry[]) {
  const anyNonIndexed = geometries.some((g) => !g.index);
  const parts = geometries.map((g) => {
    const clean = anyNonIndexed && g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(clean.attributes)) {
      if (!["position", "normal", "uv"].includes(name)) clean.deleteAttribute(name);
    }
    return clean;
  });
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error("Could not merge geometries (attribute mismatch)");
  return merged;
}

/**
 * Indexed grid surface from a parametric function. `wrapU` stitches the last column to the
 * first so closed loops (a shoe upper) have no seam in the normals. Faces point along
 * dP/du × dP/dv unless `flip` is set.
 */
export function surface(
  fn: (u: number, v: number) => Vector3,
  segmentsU: number,
  segmentsV: number,
  options: { wrapU?: boolean; uvScale?: [number, number]; flip?: boolean } = {},
) {
  const { wrapU = false, uvScale = [1, 1], flip = false } = options;
  const columns = wrapU ? segmentsU : segmentsU + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let j = 0; j <= segmentsV; j++) {
    for (let i = 0; i < columns; i++) {
      const u = i / segmentsU;
      const v = j / segmentsV;
      const p = fn(u, v);
      positions.push(p.x, p.y, p.z);
      uvs.push(u * uvScale[0], v * uvScale[1]);
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < segmentsV; j++) {
    for (let i = 0; i < segmentsU; i++) {
      const i1 = wrapU ? (i + 1) % columns : i + 1;
      const a = j * columns + i;
      const b = j * columns + i1;
      const c = (j + 1) * columns + i;
      const d = (j + 1) * columns + i1;
      if (flip) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Bends geometry by y += f(x). Normals are corrected with the inverse-transpose of the
 * deformation's Jacobian instead of being recomputed, which would flatten hard-edged meshes.
 */
export function bendY(geometry: BufferGeometry, f: (x: number) => number, df: (x: number) => number) {
  const pos = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setY(i, pos.getY(i) + f(x));
    if (normal) {
      const n = new Vector3(normal.getX(i) - df(x) * normal.getY(i), normal.getY(i), normal.getZ(i)).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
  }
  pos.needsUpdate = true;
  return geometry;
}

export function scaleUvs(geometry: BufferGeometry, su: number, sv = su) {
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geometry;
}

export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Piecewise cosine interpolation through sorted [x, y] keys. */
export function curve1d(keys: [number, number][]) {
  return (x: number) => {
    if (x <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [x1, y1] = keys[i];
      const [x0, y0] = keys[i - 1];
      if (x <= x1) {
        const t = (1 - Math.cos(((x - x0) / (x1 - x0)) * Math.PI)) / 2;
        return y0 + (y1 - y0) * t;
      }
    }
    return keys[keys.length - 1][1];
  };
}
