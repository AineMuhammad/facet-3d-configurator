/**
 * Optimises a GLB for the web: dedupe, prune, weld, then Meshopt (default) or Draco compression.
 *
 *   npm run models:import -- input.glb public/models/output.glb [--codec draco|meshopt]
 *
 * Prints a performance-budget report (see README "Performance budget").
 */
import { stat } from "node:fs/promises";
import { parseArgs } from "node:util";
import { NodeIO, type Document } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, draco, meshopt, prune, weld } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

export const BUDGET = { bytes: 2 * 1024 * 1024, triangles: 150_000, drawCalls: 60 };

export async function createIO() {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
}

function stats(doc: Document) {
  let triangles = 0;
  let drawCalls = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      drawCalls++;
      const count = prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION")?.getCount() ?? 0;
      triangles += Math.floor(count / 3);
    }
  }
  return { triangles, drawCalls };
}

export async function optimizeModel(input: string, output: string, codec: "meshopt" | "draco" = "meshopt") {
  const io = await createIO();
  const doc = await io.read(input);
  await doc.transform(
    dedup(),
    prune(),
    weld(),
    codec === "draco" ? draco({ method: "edgebreaker" }) : meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write(output, doc);

  const before = (await stat(input)).size;
  const after = (await stat(output)).size;
  const { triangles, drawCalls } = stats(doc);
  const warnings = [
    after > BUDGET.bytes && `file size ${(after / 1024).toFixed(0)} KB exceeds ${BUDGET.bytes / 1024} KB`,
    triangles > BUDGET.triangles && `${triangles} triangles exceeds ${BUDGET.triangles}`,
    drawCalls > BUDGET.drawCalls && `${drawCalls} draw calls exceeds ${BUDGET.drawCalls}`,
  ].filter(Boolean);
  console.log(
    `${output}: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB (${codec}), ${triangles} triangles, ${drawCalls} draw calls`,
  );
  for (const w of warnings) console.warn(`  ⚠ over budget: ${w}`);
  return { before, after, triangles, drawCalls, warnings };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));
if (isMain) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { codec: { type: "string", default: "meshopt" } },
  });
  const [input, output] = positionals;
  if (!input || !output || !["meshopt", "draco"].includes(values.codec!)) {
    console.error("Usage: npm run models:import -- <input.glb> <output.glb> [--codec meshopt|draco]");
    process.exit(1);
  }
  optimizeModel(input, output, values.codec as "meshopt" | "draco").catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
