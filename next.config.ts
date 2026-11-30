import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the workspace root to this project so Next.js doesn't infer the
  // home directory (which contains an unrelated lockfile).
  turbopack: {
    root: path.resolve(__dirname),
  },
  experimental: {
    // Only bundle the icons and animation pieces each page actually imports.
    optimizePackageImports: ["@phosphor-icons/react", "motion"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
