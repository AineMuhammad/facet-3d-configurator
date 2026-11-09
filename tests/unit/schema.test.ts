import { describe, expect, it } from "vitest";
import { parseProductConfig } from "@/lib/config/schema";
import { loadProduct, minimalInput } from "./fixtures";

describe("product config schema", () => {
  it.each(["aurora-chair", "stride-sneaker", "halo-lamp"])("accepts the shipped %s config", (slug) => {
    const config = loadProduct(slug);
    expect(config.options.length).toBeGreaterThanOrEqual(3);
  });

  it("fills defaults for optional fields", () => {
    const result = parseProductConfig(minimalInput());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.model.scale).toBe(1);
    expect(result.config.environment).toEqual({ preset: "studio", background: false });
    expect(result.config.ar.enabled).toBe(true);
    const toggle = result.config.options.find((o) => o.type === "toggle");
    expect(toggle && toggle.type === "toggle" && toggle.default).toBe(false);
  });

  it("rejects ids that are not URL-safe", () => {
    const input = minimalInput();
    input.options[0].id = "Fabric Type";
    const result = parseProductConfig(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].path).toBe("options.0.id");
  });

  it("rejects non-integer prices and uppercase hex colours", () => {
    const input = minimalInput();
    input.basePrice = 10.5;
    const color = input.options[1];
    if (color.type === "color") color.choices[0].color = "#D8CBB4";
    const result = parseProductConfig(input);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((i) => i.path)).toEqual(expect.arrayContaining(["basePrice", "options.1.choices.0.color"]));
    }
  });

  it("reports unknown part references with a precise path", () => {
    const input = minimalInput();
    const swap = input.options[2];
    if (swap.type === "swap") swap.choices[1].partIds = ["legs-c"];
    const result = parseProductConfig(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues).toContainEqual({ path: "options.2.choices.1.partIds.0", message: 'Unknown part "legs-c"' });
  });

  it("requires the default choice to exist", () => {
    const input = minimalInput();
    const fabric = input.options[0];
    if (fabric.type === "material") fabric.defaultChoiceId = "velvet";
    const result = parseProductConfig(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].path).toBe("options.0.defaultChoiceId");
  });

  it("rejects duplicate ids and unknown hotspot camera presets", () => {
    const input = minimalInput();
    input.parts.push({ id: "seat", label: "Again", meshes: ["X"] });
    input.hotspots = [{ id: "h", label: "H", position: [0, 0, 0], cameraPresetId: "nope" }];
    const result = parseProductConfig(input);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((i) => i.message)).toEqual(
        expect.arrayContaining(['Duplicate part id "seat"', 'Unknown camera preset "nope"']),
      );
    }
  });

  it("only allows root-relative or https asset URLs", () => {
    for (const url of ["javascript:alert(1)", "//evil.example/model.glb", "http://insecure.example/m.glb"]) {
      const input = minimalInput();
      input.model.url = url;
      expect(parseProductConfig(input).ok).toBe(false);
    }
    const input = minimalInput();
    input.model.url = "https://cdn.example.com/m.glb";
    expect(parseProductConfig(input).ok).toBe(true);
  });

  it("rejects unknown material properties", () => {
    const input = minimalInput();
    const fabric = input.options[0];
    if (fabric.type === "material") (fabric.choices[0].material as Record<string, unknown>).shininess = 3;
    expect(parseProductConfig(input).ok).toBe(false);
  });
});
