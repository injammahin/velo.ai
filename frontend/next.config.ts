import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
  },
  experimental: {
    // Shared hosting limits CPU and the number of processes per account.
    // Build with a single worker and no extra child processes so the host
    // doesn't kill `npm run build` (EAGAIN / "Killed").
    cpus: 1,
    workerThreads: false,
    webpackBuildWorker: false,
    parallelServerCompiles: false,
    parallelServerBuildTraces: false,
  },
};

export default nextConfig;
