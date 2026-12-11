/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

import middleware from "./middleware";

function nonceOf(policy: string | null) {
  return /'nonce-([^']+)'/.exec(policy ?? "")?.[1];
}

describe("middleware", () => {
  it("sends a new nonce in the report-only policy and to the page", () => {
    const first = middleware(new NextRequest("http://localhost/reset-password"));
    const second = middleware(new NextRequest("http://localhost/reset-password"));

    const policy = first.headers.get("Content-Security-Policy-Report-Only");
    expect(first.headers.get("Content-Security-Policy")).toBeNull();
    expect(Buffer.from(nonceOf(policy) ?? "", "base64")).toHaveLength(16);
    expect(nonceOf(policy)).not.toBe(
      nonceOf(second.headers.get("Content-Security-Policy-Report-Only")),
    );
    expect(first.headers.get("x-middleware-request-x-nonce")).toBe(nonceOf(policy));
    expect(first.headers.get("x-middleware-request-content-security-policy")).toBe(policy);
  });
});
