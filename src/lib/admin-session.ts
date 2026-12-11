export const SESSION_COOKIE = "admin_token";

// The API signs the admin access token for 15 min and the admin has no
// refresh, so the cookie ends with the token.
export const SESSION_MAX_AGE_SECONDS = 15 * 60;

// startsWith("application/json") also accepted "application/jsonx", a type
// that only the media type name decides.
export function isJsonContentType(header: string | null): boolean {
  return header?.split(";")[0].trim().toLowerCase() === "application/json";
}

export function isCompactJws(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)
  );
}
