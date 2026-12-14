// The browser refuses a __Host- cookie with a Domain attribute or with a path
// other than /. Before, a script on the admin origin could plant admin_token on
// a deeper path, and that cookie survived "Sair" and the next sign-in.
export const SESSION_COOKIE = "__Host-admin_token";

// The API signs the admin access token for 15 min and the admin has no
// refresh, so the cookie ends with the token.
export const SESSION_MAX_AGE_SECONDS = 15 * 60;

/**
 * 2 session cookie values mean that nothing tells which one is real, so the
 * proxy sends no token. A script can still add a Partitioned cookie of the
 * same name, and the sign-in and the sign-out expire that one too.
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
