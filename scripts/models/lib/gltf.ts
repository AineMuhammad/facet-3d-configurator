import { Document, NodeIO, type Material, type Node } from "@gltf-transform/core";
import { KHRMaterialsEmissiveStrength } from "@gltf-transform/extensions";
import { BufferGeometry, Color, Euler, Quaternion } from "three";

export interface MaterialDef {
  color: string;
  roughness: number;
  metalness: number;
  map?: Buffer;
  normalMap?: Buffer;
  emissive?: string;
  emissiveStrength?: number;
  doubleSided?: boolean;
}

export interface NodeDef {
  name: string;
  geometry?: BufferGeometry;
  material?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  children?: NodeDef[];
}

export interface ModelDef {
  name: string;
  materials: Record<string, MaterialDef>;
  nodes: NodeDef[];
}

/** glTF stores colour factors in linear space; three's Color converts from sRGB hex. */
function linear(hex: string): [number, number, number] {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
}

function buildMaterial(doc: Document, name: string, def: MaterialDef): Material {
  const material = doc
    .createMaterial(name)
    .setBaseColorFactor([...linear(def.color), 1])
    .setRoughnessFactor(def.roughness)
    .setMetallicFactor(def.metalness)
    .setDoubleSided(def.doubleSided ?? false);
  if (def.map) material.setBaseColorTexture(doc.createTexture(`${name}_color`).setImage(def.map).setMimeType("image/png"));
  if (def.normalMap) material.setNormalTexture(doc.createTexture(`${name}_normal`).setImage(def.normalMap).setMimeType("image/png"));
  if (def.emissive) {
    material.setEmissiveFactor(linear(def.emissive));
    if (def.emissiveStrength && def.emissiveStrength > 1) {
      const ext = doc.createExtension(KHRMaterialsEmissiveStrength);
      material.setExtension(ext.extensionName, ext.createEmissiveStrength().setEmissiveStrength(def.emissiveStrength));
    }
  }
  return material;
}

function buildMesh(doc: Document, name: string, geometry: BufferGeometry, material: Material) {
  const buffer = doc.getRoot().listBuffers()[0];
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  const primitive = doc.createPrimitive().setMaterial(material);
  for (const [attr, gltfName, type] of [
    ["position", "POSITION", "VEC3"],
    ["normal", "NORMAL", "VEC3"],
    ["uv", "TEXCOORD_0", "VEC2"],
  ] as const) {
    const source = geometry.getAttribute(attr);
    if (!source) continue;
    primitive.setAttribute(
      gltfName,
      doc.createAccessor().setType(type).setArray(new Float32Array(source.array as ArrayLike<number>)).setBuffer(buffer),
    );
  }
  if (geometry.index) {
    const count = geometry.getAttribute("position").count;
    const indices = count > 65535 ? new Uint32Array(geometry.index.array) : new Uint16Array(geometry.index.array);
    primitive.setIndices(doc.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer));
  }
  return doc.createMesh(name).addPrimitive(primitive);
}

export async function writeModel(path: string, model: ModelDef) {
  const doc = new Document();
  doc.createBuffer();
  const materials = new Map(Object.entries(model.materials).map(([key, def]) => [key, buildMaterial(doc, key, def)]));

  const build = (def: NodeDef): Node => {
    const node = doc.createNode(def.name);
    if (def.position) node.setTranslation(def.position);
    if (def.rotation) {
      const q = new Quaternion().setFromEuler(new Euler(...def.rotation));
      node.setRotation([q.x, q.y, q.z, q.w]);
    }
    if (def.geometry) {
      const material = materials.get(def.material ?? "");
      if (!material) throw new Error(`Node ${def.name} references unknown material "${def.material}"`);
      node.setMesh(buildMesh(doc, def.name, def.geometry, material));
    }
    def.children?.forEach((child) => node.addChild(build(child)));
    return node;
  };

  const root = doc.createNode(model.name);
  model.nodes.forEach((n) => root.addChild(build(n)));
  doc.createScene(model.name).addChild(root);
  await new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength]).write(path, doc);
}
