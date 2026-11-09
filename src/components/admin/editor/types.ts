import type { RefObject } from "react";
import type { ProductConfig } from "@/lib/config/schema";
import type { Selection } from "@/lib/config/selection";
import type { ViewerHandle } from "@/components/viewer/Viewer";

export interface PanelProps {
  config: ProductConfig;
  /** Applies a mutation to a deep copy of the config. */
  edit: (mutate: (draft: ProductConfig) => void) => void;
  /** Validation messages keyed by dotted path, e.g. "options.0.label". */
  issues: Map<string, string>;
}

export interface EditorContext extends PanelProps {
  checkedMeshes: Set<string>;
  setCheckedMeshes: (names: Set<string>) => void;
  viewerRef: RefObject<ViewerHandle | null>;
  preview: Selection;
  setPreview: (optionId: string, value: string | boolean) => void;
  placingHotspot: string | null;
  setPlacingHotspot: (id: string | null) => void;
  storageDriver: "local" | "blob";
}
