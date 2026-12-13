export const SESSION_COOKIE = "admin_token";

// The API signs the admin access token for 15 min and the admin has no
// refresh, so the cookie ends with the token.
export const SESSION_MAX_AGE_SECONDS = 15 * 60;

// The sign-in and the sign-out expire the cookie on these paths too. A script
// on the admin origin can plant an admin_token there, and the browser sends
// the cookie of the longest path first, so Path=/api/admin/ came before the
// real cookie.
export const OTHER_COOKIE_PATHS = ["/", "/api/admin/"];

/**
 * 2 admin_token values mean that a cookie of another path is still in the
 * browser, and nothing tells which one is real. The proxy then sends no token,
 * and the administrator signs in again, which expires the other paths.
 * request.cookies is not used: it keeps the last value of a repeated name.
 */
export function readSessionCookie(header: string | null): string | undefined {
  const values = (header?.split(";") ?? [])
    .map((part) => part.trim().split("="))
    .filter(([name]) => name === SESSION_COOKIE)
    .map(([, ...value]) => value.join("="));
  return values.length === 1 && values[0] ? values[0] : undefined;
}

// startsWith("application/json") also accepted "application/jsonx", a type
// that only the media type name decides.
export function isJsonContentType(header: string | null): boolean {
  return header?.split(";")[0].trim().toLowerCase() === "application/json";
}

// The API signs tokens of about 200 characters. Without a limit, a page
// script could store a cookie of 50 KB that every proxy call sends.
const MAX_TOKEN_LENGTH = 2048;

export function isCompactJws(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_TOKEN_LENGTH &&
    /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)
  );
}
