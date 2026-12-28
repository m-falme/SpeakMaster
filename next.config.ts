import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Isolating the site lets the speech model use several processor threads.
  // Every picture, font, and script comes from this site, so nothing is blocked.
  headers: () => [
    {
      source: "/:path*",
      headers: [
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
      ],
    },
  ],
};

export default nextConfig;
