const backend = (process.env.BACKEND_URL || "http://127.0.0.1:4100").replace(
  /\/$/,
  "",
);
/** @type {import('next').NextConfig} */
const config = {
  turbopack: { root: import.meta.dirname },
  experimental: { proxyClientMaxBodySize: "20mb" },
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;
