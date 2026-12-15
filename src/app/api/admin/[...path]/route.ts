import { NextResponse, type NextRequest } from "next/server";

import { isJsonContentType, readSessionCookie } from "@/lib/admin-session";
import { apiBaseUrl } from "@/lib/api-base-url";

type Context = { params: Promise<{ path: string[] }> };

// Only the calls of the admin pages. Without the list, the route would send
// the admin token to any path of the API.
const ROUTES: Record<string, RegExp[]> = {
  GET: [/^pending-locations$/, /^admin-users\/me$/],
  POST: [/^locations$/, /^admin-users$/],
  DELETE: [/^pending-locations\/[1-9]\d*$/],
};

const API_TIMEOUT_MS = 20_000;

// The answers of the API already get no-store below. The answers that this
// route makes itself need it too, or a cache can keep a 401 or a 502.
function routeError(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function forward(request: NextRequest, { params }: Context) {
  const path = (await params).path.join("/");
  if (!ROUTES[request.method]?.some((route) => route.test(path))) {
    return routeError("Not found.", 404);
  }

  // Before, a missing cookie sent "Bearer undefined" to the API.
  const token = readSessionCookie(request.headers.get("cookie"));
  if (!token) {
    return routeError("Unauthorized", 401);
  }

  // The route sends the body as JSON. A form body of another type does not
  // reach the API with a JSON content type.
  if (request.method === "POST" && !isJsonContentType(request.headers.get("content-type"))) {
    return routeError("Unsupported media type.", 415);
  }

  const api = apiBaseUrl(process.env.NEXT_PUBLIC_API);
  if (!api) {
    return routeError("The API is not available.", 502);
  }

  const body = request.method === "POST" ? await request.text() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(`${api}/${path}`, {
      method: request.method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body,
      cache: "no-store",
      // A redirect of the API would take the token to a path outside ROUTES.
      redirect: "manual",
      // Without a limit, a request that never ends keeps the queue busy.
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return timedOut ? routeError("The API did not answer.", 504) : routeError("The API is not available.", 502);
  }

  if (upstream.status >= 300 && upstream.status < 400) {
    return routeError("The API is not available.", 502);
  }

  const text = await upstream.text();
  // A Response with status 204 cannot have a body, not even "".
  return new NextResponse(upstream.status === 204 ? null : text, {
    status: upstream.status,
    headers: {
      // The API answers JSON. A text/html answer, such as an error page of
      // the host, would run as a page of the admin origin.
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export const GET = forward;
export const POST = forward;
export const DELETE = forward;
