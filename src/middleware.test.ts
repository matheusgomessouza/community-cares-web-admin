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
    expect(first.headers.get("Content-Security-Policy-Report-Only")).toBeNull();
    expect(Buffer.from(nonceOf(policy) ?? "", "base64")).toHaveLength(16);
    expect(nonceOf(policy)).not.toBe(
      nonceOf(second.headers.get("Content-Security-Policy")),
    );
    expect(first.headers.get("x-middleware-request-x-nonce")).toBe(nonceOf(policy));
    expect(first.headers.get("x-middleware-request-content-security-policy")).toBe(policy);
  });
});
