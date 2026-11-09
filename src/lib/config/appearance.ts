import type { MaterialSpec, ProductConfig } from "./schema";
import { defaultValue, isCustomColor, type Selection } from "./selection";

/**
 * The renderer-agnostic result of applying a selection to a product:
 * which named objects are hidden and which material overrides each one receives.
 * Both the WebGL viewer and the server-side AR exporter consume this.
 */
export interface MaterialOverride {
  /** true when a material choice defines the whole surface; false when only tinting the model's own material. */
  replace: boolean;
  spec: MaterialSpec;
}

export interface Appearance {
  hidden: string[];
  materials: Record<string, MaterialOverride>;
}

function meshesOf(config: ProductConfig, partIds: string[]) {
  const byId = new Map(config.parts.map((p) => [p.id, p.meshes]));
  return partIds.flatMap((id) => byId.get(id) ?? []);
}

export function resolveAppearance(config: ProductConfig, selection: Selection): Appearance {
  const controlled = new Set<string>();
  const shown = new Set<string>();
  const materials: Record<string, MaterialOverride> = {};

  const apply = (meshes: string[], spec: MaterialSpec, replace: boolean) => {
    for (const mesh of meshes) {
      const current = materials[mesh];
      materials[mesh] = replace
        ? { replace: true, spec: { ...spec } }
        : { replace: current?.replace ?? false, spec: { ...current?.spec, ...spec } };
    }
  };

  // Options apply in config order, so a later colour option tints an earlier material choice.
  for (const option of config.options) {
    const value = selection[option.id] ?? defaultValue(option);

    switch (option.type) {
      case "toggle": {
        const meshes = meshesOf(config, option.partIds);
        meshes.forEach((m) => controlled.add(m));
        if (value === true) meshes.forEach((m) => shown.add(m));
        break;
      }
      case "swap": {
        for (const choice of option.choices) {
          const meshes = meshesOf(config, choice.partIds);
          meshes.forEach((m) => controlled.add(m));
          if (choice.id === value) meshes.forEach((m) => shown.add(m));
        }
        break;
      }
      case "material": {
        const choice = option.choices.find((c) => c.id === value);
        if (choice) apply(meshesOf(config, option.partIds), choice.material, true);
        break;
      }
      case "color": {
        const color = isCustomColor(value) && option.allowCustom ? value : option.choices.find((c) => c.id === value)?.color;
        if (color) apply(meshesOf(config, option.partIds), { color }, false);
        break;
      }
    }
  }

  const hidden = [...controlled].filter((m) => !shown.has(m)).sort();
  return { hidden, materials };
}

export function referencedMeshes(config: ProductConfig): string[] {
  return [...new Set(config.parts.flatMap((p) => p.meshes))].sort();
}

/** Mesh names referenced by parts that do not exist in the loaded model. */
export function findMissingMeshes(config: ProductConfig, available: Iterable<string>): string[] {
  const names = new Set(available);
  return referencedMeshes(config).filter((m) => !names.has(m));
}
