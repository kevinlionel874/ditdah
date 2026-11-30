import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The shared decoder (../decoder) ships TypeScript source, so Next compiles it too.
  transpilePackages: ["@ditdah/decoder"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Turbopack only resolves files inside its root. The decoder lives next to
    // studio/, so the root is the repo folder that holds both.
    root: path.join(__dirname, ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
