/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

import { DELETE, POST } from "./route";

function post(body: string, contentType = "application/json") {
  return POST(
    new NextRequest("http://localhost/api/session", {
      method: "POST",
      headers: { "content-type": contentType },
      body,
    }),
  );
}

const env = process.env as Record<string, string | undefined>;

describe("POST /api/session", () => {
  const nodeEnv = env.NODE_ENV;
  afterEach(() => {
    env.NODE_ENV = nodeEnv;
  });

  it("stores the token in an httpOnly cookie that lasts 15 min", async () => {
    const response = await post(JSON.stringify({ token: "aaa.bbb.ccc" }));

    expect(response.status).toBe(200);
    const cookie = response.headers.getSetCookie()[1] ?? "";
    expect(cookie).toMatch(/^__Host-admin_token=aaa\.bbb\.ccc;/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(cookie).toMatch(/Path=\/(;|$)/);
    expect(cookie).not.toMatch(/Domain=/i);
    expect(cookie).toContain("Max-Age=900");
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it.each(["production", "development", "test"])(
    "marks the cookie Secure in %s, because the __Host- prefix needs it",
    async (nodeEnv) => {
      env.NODE_ENV = nodeEnv;
      const response = await post(JSON.stringify({ token: "aaa.bbb.ccc" }));

      expect(response.headers.getSetCookie()[1]).toMatch(/; Secure(;|$)/i);
    },
  );

  // A browser without Partitioned support reads the expiry as one for the
  // real cookie. If the expiry came last, that browser lost the session.
  it("expires a planted Partitioned copy before it sets the session cookie", async () => {
    const response = await post(JSON.stringify({ token: "aaa.bbb.ccc" }));
    const cookies = response.headers.getSetCookie();

    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toBe("__Host-admin_token=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict; Partitioned");
    expect(cookies[1]).toMatch(/^__Host-admin_token=aaa\.bbb\.ccc;/);
    expect(cookies[1]).not.toMatch(/Partitioned/i);
  });

  it("refuses a body that is not JSON, so a form on another site cannot set the cookie", async () => {
    const response = await post('{"token":"aaa.bbb.ccc","x":"="}', "text/plain");

    expect(response.status).toBe(415);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("refuses application/jsonx and accepts application/json with a charset", async () => {
    const body = JSON.stringify({ token: "aaa.bbb.ccc" });

    expect((await post(body, "application/jsonx")).status).toBe(415);
    expect((await post(body, "Application/JSON; charset=utf-8")).status).toBe(200);
  });

  it.each([
    ["no token", "{}"],
    ["a token that is not a string", '{"token":["aaa.bbb.ccc"]}'],
    ["a token with 2 parts", '{"token":"aaa.bbb"}'],
    ["a token with %", '{"token":"aaa.bbb.ccc%"}'],
    ["a token with ; that adds a cookie attribute", '{"token":"aaa.bbb.ccc; Domain=x"}'],
    ["a body that is not JSON", "not json"],
    ["a token longer than 2048 characters", JSON.stringify({ token: `aaa.bbb.${"c".repeat(2041)}` })],
  ])("refuses %s", async (_name, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});

describe("DELETE /api/session", () => {
  it("removes the cookie on the path and with the attributes of the sign-in", async () => {
    const response = await DELETE();

    expect(response.status).toBe(204);
    const cookies = response.headers.getSetCookie();
    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toBe("__Host-admin_token=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict; Partitioned");
    expect(cookies[1]).toMatch(/^__Host-admin_token=;/);
    expect(cookies[1]).not.toMatch(/Partitioned/i);
    expect(cookies[1]).toMatch(/Path=\/(;|$)/);
    expect(cookies[1]).toMatch(/; Secure(;|$)/i);
    expect(cookies[1]).toContain("Max-Age=0");
    expect(cookies[1]).toMatch(/HttpOnly/i);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
