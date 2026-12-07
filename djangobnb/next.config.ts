import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  trailingSlash: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/media/**",
      },
      {
        protocol: "http",
        hostname: "167.172.91.46",
        port: "1337",
        pathname: "/media/**",
      },
      {
        protocol: "https",
        hostname: "api.paudelsagun.com.np",
        pathname: "/media/**",
      },
      {
        protocol: "https",
        hostname: "**.onrender.com",
        pathname: "/media/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    const backendHost = process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000';
    return [
      {
        source: '/api/:path*/',
        destination: `${backendHost}/api/:path*/`,
      },
      {
        source: '/api/:path*',
        destination: `${backendHost}/api/:path*`,
      },
      {
        source: '/media/:path*',
        destination: `${backendHost}/media/:path*`,
      },
    ];
  },
};

export default nextConfig;
