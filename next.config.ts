import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp"],
  // Ảnh tải lên tối đa 15 MB
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
};

export default nextConfig;
