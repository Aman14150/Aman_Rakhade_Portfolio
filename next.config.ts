import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: "/Aman_Rakhade_Portfolio",
  env: {
    NEXT_PUBLIC_BASE_PATH: "/Aman_Rakhade_Portfolio",
  },
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
