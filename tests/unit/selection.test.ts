import { describe, expect, it } from "vitest";
import { defaultSelection, describeSelection, normalizeSelection, setOption } from "@/lib/config/selection";
import { minimalConfig } from "./fixtures";

describe("selection", () => {
  const config = minimalConfig();

  it("builds defaults from the config", () => {
    expect(defaultSelection(config)).toEqual({ fabric: "linen", color: "sand", legs: "a", pillow: false });
  });

  it("normalises untrusted input, keeping valid values only", () => {
    expect(
      normalizeSelection(config, { fabric: "leather", color: "#FF8800", legs: "zzz", pillow: "yes", extra: 1 }),
    ).toEqual({ fabric: "leather", color: "#ff8800", legs: "a", pillow: false });
  });

  it("does not read inherited properties", () => {
    const input = Object.create({ fabric: "leather" });
    expect(normalizeSelection(config, input).fabric).toBe("linen");
  });

  it("validates setOption calls", () => {
    const base = defaultSelection(config);
    expect(setOption(config, base, "legs", "b")).toEqual({ ok: true, selection: { ...base, legs: "b" } });
    expect(setOption(config, base, "legs", "#ffffff")).toEqual({ ok: false, error: 'Invalid value for option "legs"' });
    expect(setOption(config, base, "nope", "a")).toEqual({ ok: false, error: 'Unknown option "nope"' });
    expect(setOption(config, base, "pillow", "true").ok).toBe(false);
  });

  it("describes a selection in human terms", () => {
    const rows = describeSelection(config, { fabric: "leather", color: "#123456", legs: "b", pillow: true });
    expect(rows.map((r) => `${r.optionLabel}: ${r.valueLabel}`)).toEqual([
      "Fabric: Leather",
      "Colour: Custom #123456",
      "Legs: Steel",
      "Pillow: Yes",
    ]);
  });
});
