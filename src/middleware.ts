import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import {
  TRUSTED_TYPES_REPORT_ONLY,
  contentSecurityPolicy,
} from "./lib/content-security-policy";

const handleI18nRouting = createMiddleware(routing);

// The CSP spec asks for at least 128 random bits. A UUID has only 122.
function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}

export default function middleware(request: NextRequest) {
  const nonce = newNonce();
  const development = process.env.NODE_ENV === "development";
  const policy = contentSecurityPolicy({
    nonce,
    apiUrl: process.env.NEXT_PUBLIC_API,
    imageBaseUrl: process.env.NEXT_PUBLIC_S3_PUBLIC_BASE_URL,
    development,
  });

  // Next.js reads the nonce of its own scripts from the Content-Security-Policy
  // request header. The layout reads x-nonce. next-intl copies the request
  // headers to the page request.
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", policy);

  const response = handleI18nRouting(request);
  response.headers.set("Content-Security-Policy", policy);
  // Only the response gets this header. Next.js reads the nonce from the
  // Report-Only request header when the other one is missing. next dev loads
  // its modules with eval, and each eval gave a report.
  if (!development) {
    response.headers.set("Content-Security-Policy-Report-Only", TRUSTED_TYPES_REPORT_ONLY);
  }
  return response;
}

export const config = {
  // Skip Next.js internals, Vercel endpoints and files with an extension, so
  // only page requests get a locale.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
