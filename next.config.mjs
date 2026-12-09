import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// The reset link carries the token in the query string. No referrer keeps the
// token out of the requests to other hosts.
const noReferrer = [{ key: "Referrer-Policy", value: "no-referrer" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      { source: "/reset-password", headers: noReferrer },
      { source: "/en/reset-password", headers: noReferrer },
    ];
  },
};

export default withNextIntl(nextConfig);
