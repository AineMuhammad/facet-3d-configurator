import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // E2E builds into a separate directory so they never clobber a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // WASM decoders resolve files relative to their own package; keep them out of the bundle.
  serverExternalPackages: ["draco3dgltf", "meshoptimizer"],
  outputFileTracingIncludes: {
    "/api/ar/[slug]": ["./node_modules/draco3dgltf/*.wasm", "./node_modules/draco3dgltf/*.js"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
