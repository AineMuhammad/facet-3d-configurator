/** Bundles the store-owner snippet (src/embed-sdk) into public/embed.js. */
import { build } from "esbuild";

build({
  entryPoints: ["src/embed-sdk/index.ts"],
  outfile: "public/embed.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2019"],
  legalComments: "none",
}).catch(() => process.exit(1));
