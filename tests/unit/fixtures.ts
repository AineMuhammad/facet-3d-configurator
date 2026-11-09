import { readFileSync } from "node:fs";
import { join } from "node:path";
import { productConfigSchema, type ProductConfig, type ProductConfigInput } from "@/lib/config/schema";

export function loadProduct(slug: string): ProductConfig {
  const raw = JSON.parse(readFileSync(join(process.cwd(), "products", `${slug}.json`), "utf8"));
  return productConfigSchema.parse(raw);
}

/** A small hand-written config that exercises every option type. */
export function minimalInput(): ProductConfigInput {
  return {
    version: 1,
    slug: "test-chair",
    name: "Test chair",
    currency: "USD",
    basePrice: 10000,
    model: { url: "/models/test.glb" },
    parts: [
      { id: "seat", label: "Seat", meshes: ["Seat"] },
      { id: "legs-a", label: "Legs A", meshes: ["LegsA"] },
      { id: "legs-b", label: "Legs B", meshes: ["LegsB_1", "LegsB_2"] },
      { id: "pillow", label: "Pillow", meshes: ["Pillow"] },
    ],
    options: [
      {
        id: "fabric",
        type: "material",
        label: "Fabric",
        partIds: ["seat"],
        defaultChoiceId: "linen",
        choices: [
          { id: "linen", label: "Linen", material: { roughness: 0.9 } },
          { id: "leather", label: "Leather", price: 5000, material: { roughness: 0.4, clearcoat: 0.3 } },
        ],
      },
      {
        id: "color",
        type: "color",
        label: "Colour",
        partIds: ["seat", "pillow"],
        defaultChoiceId: "sand",
        allowCustom: true,
        customPrice: 1500,
        choices: [
          { id: "sand", label: "Sand", color: "#d8cbb4" },
          { id: "ink", label: "Ink", color: "#2f3a56", price: 500 },
        ],
      },
      {
        id: "legs",
        type: "swap",
        label: "Legs",
        defaultChoiceId: "a",
        choices: [
          { id: "a", label: "Wood", partIds: ["legs-a"] },
          { id: "b", label: "Steel", price: 2500, partIds: ["legs-b"] },
        ],
      },
      { id: "pillow", type: "toggle", label: "Pillow", partIds: ["pillow"], price: 1200 },
    ],
    cameraPresets: [{ id: "front", label: "Front", position: [0, 1, 2], target: [0, 0.5, 0] }],
    hotspots: [{ id: "seat", label: "Seat", position: [0, 0.5, 0], cameraPresetId: "front" }],
  };
}

export function minimalConfig(): ProductConfig {
  return productConfigSchema.parse(minimalInput());
}
