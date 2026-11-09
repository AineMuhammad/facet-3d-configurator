import { Document } from "@gltf-transform/core";
import { describe, expect, it } from "vitest";
import { bakeAppearance } from "@/lib/ar/configured-glb";

function buildDoc() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const fabric = doc.createMaterial("Fabric").setBaseColorFactor([1, 1, 1, 1]);
  const wood = doc.createMaterial("Wood").setRoughnessFactor(0.7);
  const mesh = (name: string, material: ReturnType<Document["createMaterial"]>) => {
    const position = doc.createAccessor().setType("VEC3").setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0])).setBuffer(buffer);
    return doc.createMesh(name).addPrimitive(doc.createPrimitive().setAttribute("POSITION", position).setMaterial(material));
  };
  const scene = doc.createScene();
  scene.addChild(doc.createNode("Seat").setMesh(mesh("Seat", fabric)));
  scene.addChild(doc.createNode("Legs").addChild(doc.createNode("Leg 1").setMesh(mesh("Leg", wood))));
  scene.addChild(doc.createNode("Pillow").setMesh(mesh("Pillow", fabric)));
  return { doc, fabric, wood };
}

describe("bakeAppearance (AR export)", () => {
  it("removes hidden nodes and bakes material overrides", async () => {
    const { doc, wood } = buildDoc();
    await bakeAppearance(
      doc,
      {
        hidden: ["Pillow"],
        materials: {
          Seat: { replace: true, spec: { color: "#ffffff", roughness: 0.2, clearcoat: 0.5 } },
          Legs: { replace: false, spec: { color: "#000000" } },
        },
      },
      async () => new Uint8Array(),
    );

    const names = doc.getRoot().listNodes().map((n) => n.getName());
    expect(names).toEqual(["Seat", "Legs", "Leg 1"]);

    const seat = doc.getRoot().listNodes()[0].getMesh()!.listPrimitives()[0].getMaterial()!;
    expect(seat.getRoughnessFactor()).toBe(0.2);
    expect(seat.getExtension("KHR_materials_clearcoat")).not.toBeNull();

    // Group overrides apply to children, matched by three.js-sanitised names ("Leg 1" → "Leg_1").
    const leg = doc.getRoot().listNodes()[2].getMesh()!.listPrimitives()[0].getMaterial()!;
    expect(leg).not.toBe(wood);
    expect(leg.getBaseColorFactor().slice(0, 3)).toEqual([0, 0, 0]);
    expect(leg.getRoughnessFactor()).toBe(0.7); // tint keeps the original surface
    expect(wood.getBaseColorFactor()).toEqual([1, 1, 1, 1]);
  });

  it("embeds texture maps with repeat transforms", async () => {
    const { doc } = buildDoc();
    const fetched: string[] = [];
    await bakeAppearance(
      doc,
      { hidden: [], materials: { Seat: { replace: true, spec: { map: "/textures/oak.png", textureRepeat: 2 } } } },
      async (url) => {
        fetched.push(url);
        return new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
      },
    );
    expect(fetched).toEqual(["/textures/oak.png"]);
    const seat = doc.getRoot().listNodes()[0].getMesh()!.listPrimitives()[0].getMaterial()!;
    expect(seat.getBaseColorTexture()?.getMimeType()).toBe("image/png");
    expect(seat.getBaseColorTextureInfo()?.getExtension("KHR_texture_transform")).not.toBeNull();
  });
});
