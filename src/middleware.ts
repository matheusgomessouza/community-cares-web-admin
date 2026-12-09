import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Skip Next.js internals, Vercel endpoints and files with an extension, so
  // only page requests get a locale.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
