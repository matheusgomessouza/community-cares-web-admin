/**
 * The proxy sends the admin token to this URL from the server. Over http the
 * token would cross the network as plain text, and a browser rule such as
 * mixed content does not stop a server request. So production accepts only
 * https.
 */
export function apiBaseUrl(
  value: string | undefined,
  production = process.env.NODE_ENV === "production",
): string | null {
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const allowed = production ? ["https:"] : ["https:", "http:"];
  if (!allowed.includes(url.protocol)) return null;
  return value.replace(/\/+$/, "");
}
