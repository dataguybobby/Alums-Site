import type { NextConfig } from "next";

const DESKS = "producks|protide|probucks|prodawgs|prolions";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  outputFileTracingIncludes: {
    "/**": ["./data/weeks/**/*.json"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: `/:desk(${DESKS})/index.html`, destination: "/:desk/", permanent: true },
      { source: `/:desk(${DESKS})/fantasy`, destination: "/:desk/stats/", permanent: true },
      { source: `/:desk(${DESKS})/fantasy.html`, destination: "/:desk/stats/", permanent: true },
      { source: `/:desk(${DESKS})/players`, destination: "/:desk/roster/", permanent: true },
      { source: `/:desk(${DESKS})/players.html`, destination: "/:desk/roster/", permanent: true },
      {
        source: `/:desk(${DESKS})/player.html`,
        has: [{ type: "query", key: "id", value: "(?<pid>[^&]+)" }],
        destination: "/:desk/player/:pid/",
        permanent: true,
      },
      { source: `/:desk(${DESKS})/player.html`, destination: "/:desk/roster/", permanent: true },
      {
        source: `/:desk(${DESKS})/:page(roster|stats|news|draft|shop|about|index).html`,
        destination: "/:desk/:page/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
