import {
  Color,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three";
import type { MaterialOverride } from "@/lib/config/appearance";
import type { MaterialSpec } from "@/lib/config/schema";

const textureLoader = new TextureLoader();
const textures = new Map<string, Texture>();

/** Shared texture cache; `onLoad` lets an on-demand canvas redraw once the image arrives. */
export function getTexture(url: string, srgb: boolean, repeat: number, onLoad: () => void): Texture {
  const key = `${url}|${srgb}|${repeat}`;
  const cached = textures.get(key);
  if (cached) return cached;
  const texture = textureLoader.load(url, onLoad);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.flipY = false; // match glTF UV conventions
  if (srgb) texture.colorSpace = SRGBColorSpace;
  textures.set(key, texture);
  return texture;
}

function applySpec(material: MeshStandardMaterial, spec: MaterialSpec, onTexture: () => void) {
  const physical = material instanceof MeshPhysicalMaterial ? material : null;
  const repeat = spec.textureRepeat ?? 1;
  if (spec.color) material.color.set(spec.color);
  if (spec.roughness !== undefined) material.roughness = spec.roughness;
  if (spec.metalness !== undefined) material.metalness = spec.metalness;
  if (spec.emissive) material.emissive.set(spec.emissive);
  if (spec.emissiveIntensity !== undefined) material.emissiveIntensity = spec.emissiveIntensity;
  if (spec.opacity !== undefined) {
    material.opacity = spec.opacity;
    material.transparent = spec.opacity < 1;
  }
  if (spec.map) material.map = getTexture(spec.map, true, repeat, onTexture);
  if (spec.normalMap) material.normalMap = getTexture(spec.normalMap, false, repeat, onTexture);
  if (spec.normalScale !== undefined) material.normalScale.set(spec.normalScale, spec.normalScale);
  if (physical) {
    if (spec.clearcoat !== undefined) physical.clearcoat = spec.clearcoat;
    if (spec.clearcoatRoughness !== undefined) physical.clearcoatRoughness = spec.clearcoatRoughness;
    if (spec.sheen !== undefined) physical.sheen = spec.sheen;
    if (spec.sheenRoughness !== undefined) physical.sheenRoughness = spec.sheenRoughness;
    // Without an explicit sheen colour, tint the sheen with the base colour so dark fabrics stay saturated.
    if (spec.sheenColor) physical.sheenColor = new Color(spec.sheenColor);
    else if (spec.sheen) physical.sheenColor = material.color.clone();
  }
  material.needsUpdate = true;
}

/**
 * Builds the material for one mesh. A "replace" override starts from a clean physical
 * material (so a lacquer choice drops the model's wood texture); a tint clones the original.
 */
export function buildMaterial(original: Material, override: MaterialOverride, onTexture: () => void): Material {
  const base = original instanceof MeshStandardMaterial ? original : new MeshStandardMaterial();
  let material: MeshStandardMaterial;
  if (override.replace) {
    material = new MeshPhysicalMaterial({ side: original.side, transparent: original.transparent });
  } else if (base instanceof MeshPhysicalMaterial) {
    material = base.clone();
  } else {
    // Upgrade to physical so later options can add sheen or clearcoat to a tinted surface.
    material = new MeshPhysicalMaterial();
    MeshStandardMaterial.prototype.copy.call(material, base);
  }
  applySpec(material, override.spec, onTexture);
  return material;
}

export function overrideKey(override: MaterialOverride) {
  return JSON.stringify(override);
}

const HIGHLIGHT = new Color("#3b82f6");

export function highlighted(material: Material): Material {
  const copy = material.clone();
  if (copy instanceof MeshStandardMaterial) {
    copy.emissive = HIGHLIGHT.clone();
    copy.emissiveIntensity = 0.55;
  }
  return copy;
}
