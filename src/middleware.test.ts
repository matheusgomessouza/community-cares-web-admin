/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

import middleware from "./middleware";

function nonceOf(policy: string | null) {
  return /'nonce-([^']+)'/.exec(policy ?? "")?.[1];
}

describe("middleware", () => {
  it("enforces the policy with a new nonce and gives the nonce to the page", () => {
    const first = middleware(new NextRequest("http://localhost/reset-password"));
    const second = middleware(new NextRequest("http://localhost/reset-password"));

    const policy = first.headers.get("Content-Security-Policy");
    expect(Buffer.from(nonceOf(policy) ?? "", "base64")).toHaveLength(16);
    expect(nonceOf(policy)).not.toBe(
      nonceOf(second.headers.get("Content-Security-Policy")),
    );
    expect(first.headers.get("x-middleware-request-x-nonce")).toBe(nonceOf(policy));
    expect(first.headers.get("x-middleware-request-content-security-policy")).toBe(policy);
  });

  it("reports Trusted Types sinks without blocking them, and keeps the header off the page request", () => {
    const response = middleware(new NextRequest("http://localhost/validate"));

    expect(response.headers.get("Content-Security-Policy-Report-Only")).toBe(
      "require-trusted-types-for 'script'",
    );
    expect(response.headers.get("Content-Security-Policy")).not.toContain("trusted-types");
    expect(
      response.headers.get("x-middleware-request-content-security-policy-report-only"),
    ).toBeNull();
  });

  it("sends no Trusted Types report header in next dev", () => {
    const env = process.env as Record<string, string | undefined>;
    const nodeEnv = env.NODE_ENV;
    env.NODE_ENV = "development";
    try {
      const response = middleware(new NextRequest("http://localhost/validate"));
      expect(response.headers.get("Content-Security-Policy-Report-Only")).toBeNull();
    } finally {
      env.NODE_ENV = nodeEnv;
    }
  });
});
