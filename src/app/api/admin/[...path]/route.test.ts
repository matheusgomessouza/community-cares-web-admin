/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

import { DELETE, GET, POST } from "./route";

const handlers = { GET, POST, DELETE };
const fetchMock = jest.fn();

function call(
  method: keyof typeof handlers,
  path: string,
  {
    cookie = "__Host-admin_token=aaa.bbb.ccc",
    body,
    contentType = "application/json",
  }: { cookie?: string; body?: string; contentType?: string } = {},
) {
  const request = new NextRequest(`http://localhost/api/admin/${path}`, {
    method,
    headers: cookie ? { cookie, "content-type": contentType } : {},
    body,
  });
  return handlers[method](request, { params: Promise.resolve({ path: path.split("/") }) });
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_API = "https://api.example.test";
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe("/api/admin/[...path]", () => {
  it("sends the queue request with the token of the httpOnly cookie", async () => {
    fetchMock.mockResolvedValue(
      new Response('{"payload":[]}', { status: 200, headers: { "content-type": "application/json" } }),
    );

    const response = await call("GET", "pending-locations");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ payload: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.test/pending-locations",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer aaa.bbb.ccc" },
        body: undefined,
      }),
    );
  });

  it("sends the request for the current admin with the token of the httpOnly cookie", async () => {
    fetchMock.mockResolvedValue(
      new Response('{"payload":{"name":"Ana","username":"ana"}}', {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const response = await call("GET", "admin-users/me");

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.test/admin-users/me",
      expect.objectContaining({ method: "GET", headers: { Authorization: "Bearer aaa.bbb.ccc" } }),
    );
  });

  it("sends the body of an approval and keeps the status of the API", async () => {
    fetchMock.mockResolvedValue(new Response('{"message":"x"}', { status: 201 }));
    const body = JSON.stringify({ id: 1, name: "Cozinha" });

    const response = await call("POST", "locations", { body });

    expect(response.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.test/locations",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer aaa.bbb.ccc", "Content-Type": "application/json" },
        body,
      }),
    );
  });

  it.each(["text/plain", "application/x-www-form-urlencoded", "application/jsonx"])(
    "answers 415 to a POST body of type %s and does not call the API",
    async (contentType) => {
      const response = await call("POST", "locations", { body: '{"id":1}', contentType });

      expect(response.status).toBe(415);


      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("answers JSON with no-store when the API answers HTML", async () => {
    fetchMock.mockResolvedValue(
      new Response("<script>document.title='x'</script>", { status: 502, headers: { "content-type": "text/html" } }),
    );

    const response = await call("GET", "pending-locations");

    expect(response.status).toBe(502);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("does not follow a redirect of the API", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 302, headers: { location: "https://api.example.test/other" } }));

    const response = await call("GET", "pending-locations");

    expect(response.status).toBe(502);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
  });

  it("sends no token when the request has 2 session cookies", async () => {
    const response = await call("GET", "pending-locations", {
      cookie: "NEXT_LOCALE=en; __Host-admin_token=planted.on.slash; __Host-admin_token=real.real.real",
    });

    expect(response.status).toBe(401);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores an admin_token without the __Host- prefix", async () => {
    const response = await call("GET", "pending-locations", {
      cookie: "admin_token=planted.on.deep.path",
    });

    expect(response.status).toBe(401);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the __Host- token when an old admin_token is still in the browser", async () => {
    fetchMock.mockResolvedValue(new Response("[]", { status: 200 }));

    const response = await call("GET", "pending-locations", {
      cookie: "admin_token=old.old.old; __Host-admin_token=real.real.real; admin_token=planted.a.b",
    });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.test/pending-locations",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer real.real.real" }),
      }),
    );
  });

  it("sends a rejection to the API", async () => {
    fetchMock.mockResolvedValue(new Response('{"message":"x"}', { status: 200 }));

    const response = await call("DELETE", "pending-locations/12");

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.test/pending-locations/12",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("answers 401 without a cookie and does not call the API", async () => {
    const response = await call("GET", "pending-locations", { cookie: "" });

    expect(response.status).toBe(401);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["GET", "admin-users"],
    ["GET", "admin-users/me/x"],
    ["GET", "admin-users/1"],
    ["GET", "locations"],
    ["GET", "auth/me"],
    ["GET", "pending-locations/../admin-users"],
    ["POST", "pending-locations"],
    ["POST", "uploads"],
    ["DELETE", "pending-locations/abc"],
    ["DELETE", "pending-locations/0x10"],
    ["DELETE", "locations/1"],
  ] as const)("answers 404 for %s %s and does not call the API", async (method, path) => {
    const response = await call(method, path);

    expect(response.status).toBe(404);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps a 401 of the API, so the queue asks for a new sign-in", async () => {
    fetchMock.mockResolvedValue(new Response('{"message":"Unauthorized"}', { status: 401 }));

    const response = await call("GET", "pending-locations");

    expect(response.status).toBe(401);


    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 204 without a body", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const response = await call("DELETE", "pending-locations/12");

    expect(response.status).toBe(204);
  });

  it("answers 504 when the API does not answer in time", async () => {
    fetchMock.mockRejectedValue(new DOMException("timeout", "TimeoutError"));

    const response = await call("GET", "pending-locations");

    expect(response.status).toBe(504);


    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it.each([["http://api.example.test"], [undefined]])(
    "does not send the token to the API URL %j in production",
    async (value) => {
      const env = process.env as Record<string, string | undefined>;
      const nodeEnv = env.NODE_ENV;
      env.NODE_ENV = "production";
      env.NEXT_PUBLIC_API = value;
      try {
        const response = await call("GET", "pending-locations");

        expect(response.status).toBe(502);


        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(fetchMock).not.toHaveBeenCalled();
      } finally {
        env.NODE_ENV = nodeEnv;
      }
    },
  );

  it("answers 502 when the API is not available", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const response = await call("GET", "pending-locations");

    expect(response.status).toBe(502);


    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
