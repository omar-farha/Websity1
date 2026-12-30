import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server Actions default to a 1MB request body, which a real portfolio
  // photo easily exceeds (the upload form posts the file straight through
  // a server action). Raised to just under Vercel's own ~4.5MB serverless
  // function payload ceiling, which this can't override.
  experimental: {
    serverActions: {
      bodySizeLimit: "4.5mb",
    },
  },
  async headers() {
    return ["/scene/:path*", "/projects/shots/:path*", "/projects/covers/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
    }));
  },
  images: {
    // Uploads get a new file name every time, so optimised copies never go
    // stale; keeping them a month avoids paying to resize them again.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    formats: ["image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
