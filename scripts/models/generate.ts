/**
 * Regenerates the three demo products' models and textures from code.
 * Raw GLBs go to models-src/ (git-ignored); optimised GLBs to public/models/.
 *
 *   npm run models:build
 */
import { mkdir, writeFile } from "node:fs/promises";
import { optimizeModel } from "../import-model";
import { buildChair } from "./chair";
import { buildLamp } from "./lamp";
import { writeModel, type ModelDef } from "./lib/gltf";
import { buildSneaker } from "./sneaker";
import { boucleNormal, knitNormal, oakColor } from "./textures";

const MODELS: Record<string, () => ModelDef> = {
  "aurora-chair": buildChair,
  "stride-sneaker": buildSneaker,
  "halo-lamp": buildLamp,
};

async function main() {
  await mkdir("models-src", { recursive: true });
  await mkdir("public/models", { recursive: true });
  await mkdir("public/textures", { recursive: true });

  // Standalone copies so material options can reference the same textures by URL.
  await writeFile("public/textures/boucle-normal.png", boucleNormal());
  await writeFile("public/textures/knit-normal.png", knitNormal());
  await writeFile("public/textures/oak.png", oakColor());

  for (const [slug, build] of Object.entries(MODELS)) {
    const raw = `models-src/${slug}.glb`;
    await writeModel(raw, build());
    await optimizeModel(raw, `public/models/${slug}.glb`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
