import { describe, expect, it } from "vitest";
import { findMissingMeshes, resolveAppearance } from "@/lib/config/appearance";
import { defaultSelection } from "@/lib/config/selection";
import { loadProduct, minimalConfig } from "./fixtures";

describe("resolveAppearance", () => {
  const config = minimalConfig();

  it("hides unselected swap choices and disabled toggles", () => {
    expect(resolveAppearance(config, defaultSelection(config)).hidden).toEqual(["LegsB_1", "LegsB_2", "Pillow"]);
    expect(resolveAppearance(config, { legs: "b", pillow: true }).hidden).toEqual(["LegsA"]);
  });

  it("replaces surfaces for material choices and tints with colour options", () => {
    const { materials } = resolveAppearance(config, { fabric: "leather", color: "ink" });
    expect(materials.Seat).toEqual({ replace: true, spec: { roughness: 0.4, clearcoat: 0.3, color: "#2f3a56" } });
    expect(materials.Pillow).toEqual({ replace: false, spec: { color: "#2f3a56" } });
  });

  it("applies custom colours only where allowed", () => {
    expect(resolveAppearance(config, { color: "#00ff00" }).materials.Seat.spec.color).toBe("#00ff00");
  });

  it("keeps meshes visible when one control shows them", () => {
    const chair = loadProduct("aurora-chair");
    const hidden = resolveAppearance(chair, { ...defaultSelection(chair), pillow: true }).hidden;
    expect(hidden).not.toContain("Pillow");
    expect(hidden).toEqual(["Base_Swivel", "Legs_Steel"]);
  });
});

describe("findMissingMeshes", () => {
  it("lists referenced meshes absent from the model", () => {
    expect(findMissingMeshes(minimalConfig(), ["Seat", "LegsA", "LegsB_1", "Other"])).toEqual(["LegsB_2", "Pillow"]);
  });
});
