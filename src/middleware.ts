import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import { contentSecurityPolicy } from "./lib/content-security-policy";

const handleI18nRouting = createMiddleware(routing);

// The CSP spec asks for at least 128 random bits. A UUID has only 122.
function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}

export default function middleware(request: NextRequest) {
  const nonce = newNonce();
  const policy = contentSecurityPolicy({
    nonce,
    apiUrl: process.env.NEXT_PUBLIC_API,
    imageBaseUrl: process.env.NEXT_PUBLIC_S3_PUBLIC_BASE_URL,
    development: process.env.NODE_ENV === "development",
  });

  // Next.js reads the nonce of its own scripts from the Content-Security-Policy
  // request header. The layout reads x-nonce. next-intl copies the request
  // headers to the page request.
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", policy);

  const response = handleI18nRouting(request);
  // Report-Only until production shows no violation. A wrong policy in
  // enforce mode stops every script of the admin.
  response.headers.set("Content-Security-Policy-Report-Only", policy);
  return response;
}

export const config = {
  // Skip Next.js internals, Vercel endpoints and files with an extension, so
  // only page requests get a locale.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
