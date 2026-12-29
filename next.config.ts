import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Optional: proxy /api/* to backend so cookies become same-origin in local testing.
  // Uncomment the rewrite if you want same-origin cookies while developing.
  async rewrites() {
    // const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    // return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
    return [];
  },
};

export default nextConfig;
