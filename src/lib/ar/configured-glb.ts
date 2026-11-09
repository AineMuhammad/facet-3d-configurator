import { Document, type Material, type Node, NodeIO } from "@gltf-transform/core";
import {
  ALL_EXTENSIONS,
  KHRMaterialsClearcoat,
  KHRMaterialsEmissiveStrength,
  KHRMaterialsSheen,
  KHRTextureTransform,
} from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptDecoder } from "meshoptimizer";
import { Color, PropertyBinding } from "three";
import type { Appearance, MaterialOverride } from "@/lib/config/appearance";
import type { MaterialSpec } from "@/lib/config/schema";

/**
 * Bakes a configuration into a plain GLB for viewers that cannot run our JS (Android Scene Viewer):
 * hidden parts are removed, material overrides become glTF materials, compression is stripped.
 */

export type FetchAsset = (url: string) => Promise<Uint8Array>;

let dracoDecoder: Promise<unknown> | undefined;

/** The Draco WASM module is only loaded for models that actually use Draco. */
async function getIO(model: Uint8Array) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  if (Buffer.from(model.buffer, model.byteOffset, model.byteLength).includes("KHR_draco_mesh_compression")) {
    dracoDecoder ??= draco3d.createDecoderModule();
    io.registerDependencies({ "draco3d.decoder": await dracoDecoder });
  }
  return io;
}

const linear = (hex: string): [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};

/** Same names three.js GLTFLoader produces, so config mesh names match on both sides. */
const sanitize = (name: string) => PropertyBinding.sanitizeNodeName(name);

function mimeFor(url: string) {
  return /\.jpe?g($|\?)/i.test(url) ? "image/jpeg" : /\.webp($|\?)/i.test(url) ? "image/webp" : "image/png";
}

async function applySpec(doc: Document, material: Material, spec: MaterialSpec, fetchAsset: FetchAsset) {
  if (spec.color) material.setBaseColorFactor([...linear(spec.color), material.getBaseColorFactor()[3]]);
  if (spec.roughness !== undefined) material.setRoughnessFactor(spec.roughness);
  if (spec.metalness !== undefined) material.setMetallicFactor(spec.metalness);
  if (spec.opacity !== undefined) {
    const [r, g, b] = material.getBaseColorFactor();
    material.setBaseColorFactor([r, g, b, spec.opacity]).setAlphaMode(spec.opacity < 1 ? "BLEND" : "OPAQUE");
  }
  if (spec.emissive) {
    material.setEmissiveFactor(linear(spec.emissive));
    if ((spec.emissiveIntensity ?? 1) > 1) {
      const ext = doc.createExtension(KHRMaterialsEmissiveStrength);
      material.setExtension(ext.extensionName, ext.createEmissiveStrength().setEmissiveStrength(spec.emissiveIntensity!));
    }
  }
  if (spec.clearcoat !== undefined) {
    const ext = doc.createExtension(KHRMaterialsClearcoat);
    material.setExtension(
      ext.extensionName,
      ext.createClearcoat().setClearcoatFactor(spec.clearcoat).setClearcoatRoughnessFactor(spec.clearcoatRoughness ?? 0),
    );
  }
  if (spec.sheen) {
    const ext = doc.createExtension(KHRMaterialsSheen);
    const sheenColor = spec.sheenColor ?? spec.color ?? "#ffffff";
    material.setExtension(
      ext.extensionName,
      ext.createSheen().setSheenColorFactor(linear(sheenColor).map((c) => c * spec.sheen!) as [number, number, number]).setSheenRoughnessFactor(spec.sheenRoughness ?? 0.5),
    );
  }

  const repeat = spec.textureRepeat ?? 1;
  const loadTexture = async (url: string) => doc.createTexture(url).setImage(await fetchAsset(url)).setMimeType(mimeFor(url));
  const withRepeat = (info: ReturnType<Material["getBaseColorTextureInfo"]>) => {
    if (!info || repeat === 1) return;
    const ext = doc.createExtension(KHRTextureTransform);
    info.setExtension(ext.extensionName, ext.createTransform().setScale([repeat, repeat]));
  };
  if (spec.map) {
    material.setBaseColorTexture(await loadTexture(spec.map));
    withRepeat(material.getBaseColorTextureInfo());
  }
  if (spec.normalMap) {
    material.setNormalTexture(await loadTexture(spec.normalMap)).setNormalScale(spec.normalScale ?? 1);
    withRepeat(material.getNormalTextureInfo());
  }
}

export async function bakeAppearance(doc: Document, appearance: Appearance, fetchAsset: FetchAsset) {
  const hidden = new Set(appearance.hidden);
  const parents = new Map<Node, Node | null>();
  const visit = (node: Node, parent: Node | null) => {
    parents.set(node, parent);
    node.listChildren().forEach((child) => visit(child, node));
  };
  doc.getRoot().listScenes().forEach((scene) => scene.listChildren().forEach((n) => visit(n, null)));

  const overrideFor = (node: Node): MaterialOverride | undefined => {
    for (let n: Node | null | undefined = node; n; n = parents.get(n)) {
      const override = appearance.materials[sanitize(n.getName())];
      if (override) return override;
    }
    return undefined;
  };

  // Resolve materials before removing nodes so the parent map stays valid.
  const built = new Map<string, Material>();
  for (const node of parents.keys()) {
    const mesh = node.getMesh();
    const override = mesh && overrideFor(node);
    if (!mesh || !override) continue;
    for (const primitive of mesh.listPrimitives()) {
      const original = primitive.getMaterial();
      const key = `${original?.getName() ?? ""}|${JSON.stringify(override)}`;
      let material = built.get(key);
      if (!material) {
        material = override.replace || !original ? doc.createMaterial(key).setDoubleSided(original?.getDoubleSided() ?? false) : original.clone();
        await applySpec(doc, material, override.spec, fetchAsset);
        built.set(key, material);
      }
      primitive.setMaterial(material);
    }
  }

  for (const node of parents.keys()) {
    if (hidden.has(sanitize(node.getName()))) node.dispose();
  }
}

export async function buildConfiguredGlb(model: Uint8Array, appearance: Appearance, fetchAsset: FetchAsset) {
  const io = await getIO(model);
  const doc = await io.readBinary(model);
  await bakeAppearance(doc, appearance, fetchAsset);
  // Decoded geometry is written back uncompressed for maximum viewer compatibility.
  for (const ext of doc.getRoot().listExtensionsUsed()) {
    if (ext.extensionName === "EXT_meshopt_compression" || ext.extensionName === "KHR_draco_mesh_compression") ext.dispose();
  }
  await doc.transform(prune());
  return io.writeBinary(doc);
}
