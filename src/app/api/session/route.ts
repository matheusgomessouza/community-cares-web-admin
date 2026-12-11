import { NextResponse, type NextRequest } from "next/server";

import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  isCompactJws,
  isJsonContentType,
} from "@/lib/admin-session";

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

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    // Only the proxy reads the cookie. Pages, RSC requests and static files
    // do not get it. The __Host- prefix needs Path=/, so the name has none.
    path: "/api/admin",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
