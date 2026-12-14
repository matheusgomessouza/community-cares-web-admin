import { NextResponse, type NextRequest } from "next/server";

import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  isCompactJws,
  isJsonContentType,
} from "@/lib/admin-session";

// A shared cache must not keep the answer that carries the Set-Cookie.
const NO_STORE = { "Cache-Control": "no-store" };

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    // The __Host- prefix needs Secure and Path=/. Chromium and Firefox treat
    // http://localhost as secure, so next dev keeps the cookie.
    secure: true,
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}

// Chromium keeps a Partitioned cookie apart from the real one, so the HttpOnly
// cookie does not stop a script from adding __Host-admin_token; Partitioned.
// That cookie survived the sign-out and the next sign-in, and the proxy got 2
// values. response.cookies keeps 1 value for each name, so this expiry goes
// in its own header, after response.cookies.set.
function expirePartitionedCopy(response: NextResponse) {
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict; Partitioned`,
  );
}

/**
 * The sign-in form sends the token here right after the API answers. The
 * cookie is httpOnly, so a script on the page cannot read the token later.
 *
 * The sign-in itself stays a browser call to the API. Through this route the
 * API would see 1 Vercel address for every admin, and its rate limit would
 * block all admins after 10 failures.
 */
export async function POST(request: NextRequest) {
  // A form on another site can send text/plain but not application/json
  // without a CORS preflight, which this route refuses. So another site
  // cannot put its own token in the admin cookie.
  if (!isJsonContentType(request.headers.get("content-type"))) {
    return NextResponse.json({ message: "Unsupported media type." }, { status: 415 });
  }

  const body = (await request.json().catch(() => null)) as { token?: unknown } | null;
  const token = body?.token;
  if (!isCompactJws(token)) {
    return NextResponse.json({ message: "Invalid token." }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true }, { headers: NO_STORE });
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(SESSION_MAX_AGE_SECONDS));
  expirePartitionedCopy(response);
  return response;
}

/**
 * Sign-out. The cookie is httpOnly, so only the server can remove it. Another
 * site cannot send a DELETE without a CORS preflight, which this route
 * refuses.
 */
export async function DELETE() {
  const response = new NextResponse(null, { status: 204, headers: NO_STORE });
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  expirePartitionedCopy(response);
  return response;
}
