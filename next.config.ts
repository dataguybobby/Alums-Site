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
  // Proxy issues the slash 308 (and one-hop legacy player URLs). If Next
  // adds the slash first, /desk/herbert never reaches the player redirect.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    minimumCacheTTL: 14400,
    localPatterns: [{ pathname: "/**" }],
  },
  outputFileTracingIncludes: {
    "/[desk]/player/[id]/**": ["./data/weeks/**/*.json", "./data/players-history.json"],
    "/[desk]/season/[year]/**": ["./data/weeks/**/*.json", "./data/players-history.json"],
    "/**": ["./data/weeks/2026/**/*.json", "./data/players-history.json"],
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
        source: `/:desk(${DESKS})/:page(roster|stats|news|draft|shop|about|index).html`,
        destination: "/:desk/:page/",
        permanent: true,
      },
      {
        source: `/:desk(${DESKS})/season/2026`,
        destination: "/:desk/",
        permanent: true,
      },
      {
        source: `/:desk(${DESKS})/season/2026/:path*`,
        destination: "/:desk/:path*",
        permanent: true,
      },
      {
        source: `/:desk(${DESKS})/player/:id/2026`,
        destination: "/:desk/player/:id/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
