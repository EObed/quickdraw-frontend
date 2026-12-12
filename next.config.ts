import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Deploy settings (T16). On Vercel (preview or production) a missing or
// local value would build fine and then fail in confusing ways, so stop the
// build with a clear message instead. Local builds keep the localhost
// defaults.
if (process.env.VERCEL_ENV) {
  const problems: string[] = [];
  for (const name of ["API_URL", "NEXT_PUBLIC_SOCKET_URL"]) {
    const value = process.env[name];
    if (!value) problems.push(`${name} is not set`);
    else if (!value.startsWith("https://"))
      problems.push(`${name} must be the backend's https:// address`);
  }
  if ((process.env.QUICKDRAW_PROXY_SECRET ?? "").length < 32) {
    problems.push(
      "QUICKDRAW_PROXY_SECRET must be set to the backend's FRONTEND_PROXY_SECRET (32+ characters)",
    );
  }
  if (problems.length > 0) {
    throw new Error(`Deploy settings:\n- ${problems.join("\n- ")}`);
  }
}

// The browser may only open live connections to our own site and the game
// server's socket. Socket.IO starts over http(s) and then upgrades to ws(s),
// so both forms of the address are allowed.
const socketUrl = new URL(
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000",
);
const socketWsOrigin = `${socketUrl.protocol === "https:" ? "wss:" : "ws:"}//${socketUrl.host}`;

// Content-Security-Policy (G13): tells the browser which sources it may load
// scripts, styles, images, fonts and connections from, so injected code
// can't run or send data elsewhere. No nonces: they would force every page
// to render on each request, which doesn't work with cacheComponents.
// 'unsafe-inline' is needed for Next.js's own inline scripts and styles.
const contentSecurityPolicy = [
  "default-src 'self'",
  // React uses eval in development only, for better error messages.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  // next/font downloads the Google fonts at build time and serves them from
  // our own site, so no Google address is needed.
  "font-src 'self'",
  `connect-src 'self' ${socketUrl.origin} ${socketWsOrigin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Production only: on a phone testing over Wi-Fi (plain http) this would
  // turn every request into https and break the page.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
