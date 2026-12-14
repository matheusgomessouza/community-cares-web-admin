import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Reset links sent before the "#token=" format carry the token in the query
// string. No referrer keeps the token out of the requests to other hosts.
const noReferrer = [{ key: "Referrer-Policy", value: "no-referrer" }];

// No other site may show the admin in a frame. The sign-in and the new
// administrator form would be open to clickjacking. The policy of the
// middleware has frame-ancestors 'none', but the middleware does not run for
// files, /_next and the 404 of a path with a dot. This header is the frame
// block of those paths.
// A Content-Security-Policy header here can take the place of the middleware
// policy, and Next.js then finds no nonce for its scripts: in production on
// Vercel, only the inline script of the layout had the nonce while this
// header existed.
const noFraming = [{ key: "X-Frame-Options", value: "DENY" }];

// The routes under /api answer JSON only. If an answer is read as a page, the
// browser must not guess its type or run a script from it.
const apiOnly = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; sandbox" },
];

// A site that opened the admin keeps a handle to its window and can change
// the "#" part of the reset page, which swaps the token without a reload.
// same-origin breaks that handle. The admin opens no window of another site
// that needs to talk back.
const noOpener = [{ key: "Cross-Origin-Opener-Policy", value: "same-origin" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // X-Powered-By only tells a scanner which framework serves the admin.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: noFraming },
      { source: "/api/:path*", headers: apiOnly },
      { source: "/reset-password", headers: noReferrer },
      { source: "/en/reset-password", headers: noReferrer },
      { source: "/:path*", headers: noOpener },
    ];
  },
};

export default withNextIntl(nextConfig);
