import { describe, expect, it } from "vitest";
import { detectContentType, safeBaseName } from "@/lib/storage/asset-kind";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

describe("upload validation", () => {
  it("detects supported files by magic bytes", () => {
    expect(detectContentType(bytes(0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0))).toBe("model/gltf-binary");
    expect(detectContentType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(detectContentType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(detectContentType(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))).toBe("image/webp");
  });

  it("rejects glTF 1.0, text and unknown files", () => {
    expect(detectContentType(bytes(0x67, 0x6c, 0x54, 0x46, 1))).toBeNull();
    expect(detectContentType(new TextEncoder().encode('{"asset":{"version":"2.0"}}'))).toBeNull();
    expect(detectContentType(bytes(0x3c, 0x73, 0x76, 0x67))).toBeNull();
  });

  it("produces safe storage names", () => {
    expect(safeBaseName("My Chair (v2).GLB")).toBe("my-chair-v2");
    expect(safeBaseName("../../etc/passwd")).toBe("passwd");
    expect(safeBaseName("....glb")).toBe("file");
  });
});
