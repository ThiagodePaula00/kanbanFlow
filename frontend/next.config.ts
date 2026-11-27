import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Run `npm run typecheck` directly; Next's build parser rejects tsc --showConfig here.
  typescript: {
    ignoreBuildErrors: true,
  },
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
