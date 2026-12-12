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
    const cookie = response.headers.getSetCookie()[0] ?? "";
    expect(cookie).toContain("admin_token=aaa.bbb.ccc");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(cookie).toMatch(/Path=\/api\/admin(;|$)/);
    expect(cookie).toContain("Max-Age=900");
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("marks the cookie Secure in production", async () => {
    env.NODE_ENV = "production";
    const response = await post(JSON.stringify({ token: "aaa.bbb.ccc" }));

    expect(response.headers.get("set-cookie")).toMatch(/Secure/i);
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
  it("removes the cookie on the path that the sign-in used", async () => {
    const response = await DELETE();

    expect(response.status).toBe(204);
    const cookie = response.headers.getSetCookie()[0] ?? "";
    expect(cookie).toMatch(/^admin_token=;/);
    expect(cookie).toMatch(/Path=\/api\/admin(;|$)/);
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it.each(["/", "/api/admin/"])("also expires an admin_token on Path=%s", async (path) => {
    const response = await DELETE();

    expect(response.headers.getSetCookie()).toContainEqual(
      expect.stringMatching(new RegExp(`^admin_token=; Path=${path.replace(/\//g, "\\/")}; Max-Age=0`)),
    );
  });
});

describe("POST /api/session and the other paths", () => {
  it.each(["/", "/api/admin/"])("expires an admin_token on Path=%s at sign-in", async (path) => {
    const response = await POST(
      new NextRequest("http://localhost/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "aaa.bbb.ccc" }),
      }),
    );
    const cookies = response.headers.getSetCookie();

    expect(cookies[0]).toContain("admin_token=aaa.bbb.ccc");
    expect(cookies).toContainEqual(`admin_token=; Path=${path}; Max-Age=0; HttpOnly; SameSite=Strict`);
  });
});
