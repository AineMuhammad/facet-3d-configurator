import { describe, expect, it } from "vitest";
import { calculatePrice, formatDelta, formatMoney, toMajorUnits, toMinorUnits } from "@/lib/config/price";
import { defaultSelection } from "@/lib/config/selection";
import { productConfigSchema } from "@/lib/config/schema";
import { loadProduct, minimalConfig, minimalInput } from "./fixtures";

describe("calculatePrice", () => {
  const config = minimalConfig();

  it("returns the base price for the default selection", () => {
    const price = calculatePrice(config, defaultSelection(config));
    expect(price.total).toBe(10000);
    expect(price.lines.map((l) => l.optionId)).toEqual(["fabric", "color", "legs"]);
  });

  it("adds choice deltas, custom colour surcharge and enabled toggles", () => {
    const price = calculatePrice(config, { fabric: "leather", color: "#abcdef", legs: "b", pillow: true });
    expect(price.lines).toEqual([
      { optionId: "fabric", label: "Fabric", value: "Leather", amount: 5000 },
      { optionId: "color", label: "Colour", value: "Custom #abcdef", amount: 1500 },
      { optionId: "legs", label: "Legs", value: "Steel", amount: 2500 },
      { optionId: "pillow", label: "Pillow", value: "Added", amount: 1200 },
    ]);
    expect(price.total).toBe(10000 + 5000 + 1500 + 2500 + 1200);
  });

  it("falls back to the default choice for unknown values", () => {
    expect(calculatePrice(config, { fabric: "ghost" }).total).toBe(10000);
  });

  it("never goes below zero with discounts", () => {
    const input = minimalInput();
    const legs = input.options[2];
    if (legs.type === "swap") legs.choices[1].price = -50000;
    const discounted = productConfigSchema.parse(input);
    expect(calculatePrice(discounted, { legs: "b" }).total).toBe(0);
  });

  it("prices a shipped product", () => {
    const chair = loadProduct("aurora-chair");
    const price = calculatePrice(chair, { ...defaultSelection(chair), fabric: "velvet", base: "swivel", pillow: true });
    expect(price.total).toBe(89000 + 12000 + 9000 + 3500);
  });
});

describe("money formatting", () => {
  it("formats minor units per currency", () => {
    expect(formatMoney(123450, "USD")).toBe("$1,234.50");
    expect(formatMoney(1500, "JPY")).toBe("¥1,500");
    expect(formatMoney(999, "EUR", "de-DE")).toBe("9,99\u00a0€");
  });

  it("formats deltas", () => {
    expect(formatDelta(0, "USD")).toBe("Included");
    expect(formatDelta(4000, "USD")).toBe("+$40.00");
    expect(formatDelta(-1500, "USD")).toBe("−$15.00");
  });

  it("converts between major and minor units", () => {
    expect(toMinorUnits(12.5, "USD")).toBe(1250);
    expect(toMinorUnits(0.1 + 0.2, "USD")).toBe(30);
    expect(toMinorUnits(1500, "JPY")).toBe(1500);
    expect(toMajorUnits(1250, "USD")).toBe(12.5);
  });
});
