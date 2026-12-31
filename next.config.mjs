/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  output: "standalone",

  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin"
          }
        ]
      },
      ...[
        "/reset-password",
        "/forgot-password",
        "/api/auth/reset-password/:path*",
        "/api/auth/request-password-reset"
      ].map(source => ({
        source,
        headers: [
          {
            key: "Referrer-Policy",
            value: "no-referrer"
          },
          {
            key: "Cache-Control",
            value: "private, no-store"
          },
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow"
          }
        ]
      }))
    ];
  },

  logging: {
    incomingRequests: {
      ignore: [
        /\/reset-password(?:[/?]|$)/,
        /\/request-password-reset(?:[/?]|$)/
      ]
    }
  }
};

export default nextConfig;