import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    output: "standalone",
    distDir: isDev ? ".next-dev" : ".next",
    ...(isDev
      ? {}
      : {
          async headers() {
            return [
              {
                // Cache static game assets to reduce repeat Cloud Run egress and requests.
                source: "/assets/:path*",
                headers: [
                  {
                    key: "Cache-Control",
                    value: "public, max-age=86400, stale-while-revalidate=604800",
                  },
                ],
              },
            ];
          },
        }),
  };
}
