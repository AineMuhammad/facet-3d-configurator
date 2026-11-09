import { Box3, Mesh, Sphere, Vector3 } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export interface ModelInspection {
  meshCount: number;
  triangles: number;
  bytes: number;
  cameraPreset: { position: [number, number, number]; target: [number, number, number] };
}

const r = (n: number) => Math.round(n * 1000) / 1000;

/** Parses a GLB in the browser to validate it and derive a framing camera before upload. */
export async function inspectModel(file: File): Promise<ModelInspection> {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader().setDecoderPath("/draco/");
  loader.setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  try {
    const gltf = await loader.parseAsync(await file.arrayBuffer(), "");
    let meshCount = 0;
    let triangles = 0;
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      meshCount++;
      const g = o.geometry;
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    if (meshCount === 0) throw new Error("The file contains no meshes.");

    const sphere = new Box3().setFromObject(gltf.scene).getBoundingSphere(new Sphere());
    const radius = sphere.radius || 1;
    const direction = new Vector3(0.6, 0.45, 0.75).normalize().multiplyScalar(radius * 3);
    const position = sphere.center.clone().add(direction);
    return {
      meshCount,
      triangles: Math.round(triangles),
      bytes: file.size,
      cameraPreset: {
        position: [r(position.x), r(position.y), r(position.z)],
        target: [r(sphere.center.x), r(sphere.center.y), r(sphere.center.z)],
      },
    };
  } finally {
    draco.dispose();
  }
}
