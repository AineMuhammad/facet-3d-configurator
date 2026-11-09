import { describe, expect, it } from "vitest";
import { uniqueId } from "@/lib/config/ids";
import { idSchema } from "@/lib/config/schema";

describe("uniqueId", () => {
  it("slugifies labels into valid ids", () => {
    for (const label of ["Oak legs", "Bouclé fabric!", "  ", "Ünïcødé — Seat", "x".repeat(80)]) {
      expect(idSchema.safeParse(uniqueId(label, [])).success).toBe(true);
    }
    expect(uniqueId("Bouclé fabric!", [])).toBe("boucle-fabric");
  });

  it("appends a counter when the id is taken", () => {
    expect(uniqueId("Oak legs", ["oak-legs", "oak-legs-2"])).toBe("oak-legs-3");
    expect(uniqueId("", [])).toBe("item");
  });
});
