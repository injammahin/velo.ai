import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
  },
  experimental: {
    // Shared hosting limits CPU usage; build with a single worker so the
    // host doesn't kill `npm run build`. (Same as the live server's override.)
    cpus: 1,
  },
};

export default nextConfig;
