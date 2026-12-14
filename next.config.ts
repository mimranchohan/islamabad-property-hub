import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["pg"],
  compress: true,
  poweredByHeader: false,

  // ✅ Next.js 16: fix workspace root warning
  turbopack: {
    root: __dirname,
  },

  // ✅ React Compiler: auto-memoization (no more useMemo/useCallback boilerplate)
  reactCompiler: true,

  // ✅ Security & Performance Headers
  async headers() {
    return [
      {
        // Dynamic app & API routes stay no-store for fresh auth/inventory state
        // (Next.js automatically caches /_next/static/* immutably)
        source: "/(api|admin|agent|login)(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store, must-revalidate" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' data: https://fonts.gstatic.com",
              "img-src 'self' data: https: blob:",
              "connect-src 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
