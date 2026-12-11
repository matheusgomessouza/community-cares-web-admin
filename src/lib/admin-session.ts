export const SESSION_COOKIE = "admin_token";

// The API signs the admin access token for 15 min and the admin has no
// refresh, so the cookie ends with the token.
export const SESSION_MAX_AGE_SECONDS = 15 * 60;

/**
 * The browser sends the cookie with the longest path first, so the cookie of
 * Path=/api/admin comes before an older or planted admin_token of Path=/.
 * request.cookies keeps the last value of a repeated name, which was that
 * other cookie.
 */
export function readSessionCookie(header: string | null): string | undefined {
  for (const part of header?.split(";") ?? []) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=") || undefined;
  }
  return undefined;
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
