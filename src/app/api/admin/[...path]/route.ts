import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, isJsonContentType } from "@/lib/admin-session";

type Context = { params: { path: string[] } };

// Only the calls of the admin pages. Without the list, the route would send
// the admin token to any path of the API.
const ROUTES: Record<string, RegExp[]> = {
  GET: [/^pending-locations$/],
  POST: [/^locations$/, /^admin-users$/],
  DELETE: [/^pending-locations\/[1-9]\d*$/],
};

const API_TIMEOUT_MS = 20_000;

async function forward(request: NextRequest, { params }: Context) {
  const path = params.path.join("/");
  if (!ROUTES[request.method]?.some((route) => route.test(path))) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  // Before, a missing cookie sent "Bearer undefined" to the API.
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  // The route sends the body as JSON. A form body of another type does not
  // reach the API with a JSON content type.
  if (request.method === "POST" && !isJsonContentType(request.headers.get("content-type"))) {
    return NextResponse.json({ message: "Unsupported media type." }, { status: 415 });
  }

  const body = request.method === "POST" ? await request.text() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(`${process.env.NEXT_PUBLIC_API}/${path}`, {
      method: request.method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body,
      cache: "no-store",
      // Without a limit, a request that never ends keeps the queue busy.
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return NextResponse.json(
      { message: timedOut ? "The API did not answer." : "The API is not available." },
      { status: timedOut ? 504 : 502 },
    );
  }

  const text = await upstream.text();
  // A Response with status 204 or 304 cannot have a body, not even "".
  return new NextResponse(upstream.status === 204 || upstream.status === 304 ? null : text, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
    },
  });
}

export const GET = forward;
export const POST = forward;
export const DELETE = forward;
