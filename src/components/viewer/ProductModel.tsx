"use client";

import { useGLTF } from "@react-three/drei";
import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Box3, type Group, type Material, Mesh, type Object3D, Sphere } from "three";
import type { Appearance, MaterialOverride } from "@/lib/config/appearance";
import { buildMaterial, highlighted, overrideKey } from "@/lib/viewer/materials";

export const DRACO_DECODER_PATH = "/draco/";

export interface ModelInfo {
  /** The positioned, scaled wrapper group; its only child is the glTF scene. */
  root: Group;
  bounds: Sphere;
}

interface Props {
  url: string;
  scale: number;
  position: [number, number, number];
  appearance: Appearance;
  highlight?: string[];
  onLoaded?: (info: ModelInfo) => void;
  onPick?: (point: [number, number, number], objectName: string) => void;
}

/** Nearest ancestor (or self) whose name has an entry in `lookup`. */
function findOwned<T>(object: Object3D, lookup: (name: string) => T | undefined): T | undefined {
  for (let o: Object3D | null = object; o; o = o.parent) {
    const hit = o.name ? lookup(o.name) : undefined;
    if (hit !== undefined) return hit;
  }
  return undefined;
}

export function ProductModel({ url, scale, position, appearance, highlight, onLoaded, onPick }: Props) {
  const { scene } = useGLTF(url, DRACO_DECODER_PATH, true);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  const cache = useRef(new Map<string, Material>());

  // Clone so two viewers of the same URL never fight over visibility or materials.
  const root = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      o.userData.facetVisible = o.visible;
      if (o instanceof Mesh) o.userData.facetMaterial = o.material;
    });
    return clone;
  }, [scene]);

  useLayoutEffect(() => {
    const hidden = new Set(appearance.hidden);
    const highlightSet = new Set(highlight ?? []);
    const materials = cache.current;
    const lookupOverride = (name: string): MaterialOverride | undefined => appearance.materials[name];

    root.traverse((object) => {
      object.visible = object.userData.facetVisible !== false && !(object.name && hidden.has(object.name));
      if (!(object instanceof Mesh)) return;
      const original = object.userData.facetMaterial as Material;
      const override = findOwned(object, lookupOverride);
      const isHighlighted = highlightSet.size > 0 && findOwned(object, (n) => (highlightSet.has(n) ? true : undefined));
      if (!override && !isHighlighted) {
        object.material = original;
        return;
      }
      const key = `${original.uuid}|${override ? overrideKey(override) : ""}|${isHighlighted ? "h" : ""}`;
      let material = materials.get(key);
      if (!material) {
        material = override ? buildMaterial(original, override, invalidate) : original;
        if (isHighlighted) material = highlighted(material);
        materials.set(key, material);
      }
      object.material = material;
    });
    invalidate();
  }, [root, appearance, highlight, invalidate]);

  useEffect(() => {
    const materials = cache.current;
    return () => {
      for (const m of materials.values()) m.dispose();
      materials.clear();
    };
  }, [root]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.updateWorldMatrix(true, true);
    const bounds = new Box3().setFromObject(group).getBoundingSphere(new Sphere());
    onLoaded?.({ root: group, bounds });
  }, [root, onLoaded]);

  const handlePick = onPick
    ? (event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        const name = findOwned(event.object, (n) => n) ?? "";
        onPick([event.point.x, event.point.y, event.point.z], name);
      }
    : undefined;

  return (
    <group ref={groupRef} scale={scale} position={position} onClick={handlePick}>
      <primitive object={root} />
    </group>
  );
}
