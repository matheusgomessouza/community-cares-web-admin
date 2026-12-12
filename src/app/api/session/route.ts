import { NextResponse, type NextRequest } from "next/server";

import {
  OTHER_COOKIE_PATHS,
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
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    // Only the proxy reads the cookie. Pages, RSC requests and static files
    // do not get it. The __Host- prefix needs Path=/, so the name has none.
    // The sign-out must use the same path, or the browser keeps the cookie.
    path: "/api/admin",
    maxAge,
  };
}

// response.cookies keeps 1 value for each name, so the other paths go in
// headers of their own. Call this after response.cookies.set: set() writes
// the Set-Cookie headers again and drops the earlier ones.
function expireOtherPaths(response: NextResponse) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  for (const path of OTHER_COOKIE_PATHS) {
    response.headers.append(
      "Set-Cookie",
      `${SESSION_COOKIE}=; Path=${path}; Max-Age=0; HttpOnly; SameSite=Strict${secure}`,
    );
  }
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
  expireOtherPaths(response);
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
  expireOtherPaths(response);
  return response;
}
