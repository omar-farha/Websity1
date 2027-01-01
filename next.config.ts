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
  // The browser that photographs clients' websites is a file the build can't
  // see being used, so it is named here.
  outputFileTracingIncludes: { "/dashboard/capture": ["./node_modules/@sparticuz/chromium/bin/**"] },
  // Addresses shared while several homepages were being compared.
  async redirects() {
    return ["/city", "/black", "/habd"].map((source) => ({ source, destination: source === "/habd" ? "/ar" : "/", permanent: false }));
  },
  async headers() {
    return ["/scene/:path*", "/logos/:path*", "/projects/shots/:path*", "/projects/screens/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
    }));
  },
  // Every picture is already a small WebP: the ones in public/ are made that
  // way and dashboard uploads are converted on arrival. Serving them as they
  // are keeps the site off Vercel's monthly image quota, which answers 402 and
  // leaves pictures blank once it is used up.
  images: { unoptimized: true },
};

export default nextConfig;
