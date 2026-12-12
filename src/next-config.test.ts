/**
 * @jest-environment node
 */
import nextConfig from "../next.config.mjs";

type Rule = { source: string; headers: { key: string; value: string }[] };

async function headersFor(source: string) {
  const rules = (await nextConfig.headers!()) as Rule[];
  return rules.filter((rule) => rule.source === source).flatMap((rule) => rule.headers);
}

describe("next.config headers", () => {
  it("keeps X-Frame-Options on every path", async () => {
    expect(await headersFor("/:path*")).toContainEqual({ key: "X-Frame-Options", value: "DENY" });
  });

  it("breaks the window handle of a site that opened the admin", async () => {
    expect(await headersFor("/:path*")).toContainEqual({
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin",
    });
  });

  it("sets no Content-Security-Policy on the pages, so the policy of the middleware gives the nonce", async () => {
    const keys = (await headersFor("/:path*")).map(({ key }) => key.toLowerCase());

    expect(keys).not.toContain("content-security-policy");
  });

  it("keeps the strict policy on the API routes", async () => {
    expect(await headersFor("/api/:path*")).toContainEqual({
      key: "Content-Security-Policy",
      value: "default-src 'none'; frame-ancestors 'none'; sandbox",
    });
  });
});
