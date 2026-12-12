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
});
