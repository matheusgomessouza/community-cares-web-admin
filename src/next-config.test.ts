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
  it("does not send X-Powered-By", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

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
    const rules = (await nextConfig.headers!()) as Rule[];
    const pageRules = rules.filter((rule) => rule.source !== "/api/:path*");

    expect(pageRules.length).toBeGreaterThan(0);
    for (const rule of pageRules) {
      expect({ source: rule.source, keys: rule.headers.map(({ key }) => key.toLowerCase()) }).toEqual({
        source: rule.source,
        keys: expect.not.arrayContaining(["content-security-policy"]),
      });
    }
  });

  it("keeps the strict policy on the API routes", async () => {
    expect(await headersFor("/api/:path*")).toContainEqual({
      key: "Content-Security-Policy",
      value: "default-src 'none'; frame-ancestors 'none'; sandbox",
    });
  });
});
