import type { NextConfig } from "next";

// Empty for local development and for user sites or custom domains.
// The GitHub Actions build sets it to "/<repo>".
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  // Each language has its own <html>, so there is no shared layout to put the 404 page in.
  experimental: { globalNotFound: true },
};

export default nextConfig;
