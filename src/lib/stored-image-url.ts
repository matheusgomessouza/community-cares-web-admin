// POST /uploads of the API writes only keys of this form. The API applies the
// same rule when it stores a URL (api/lib/stored-image-url.ts of the server).
const STORED_KEY =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/**
 * The submitter controls image_url, and rows from before the API check can
 * hold any URL. A foreign host would get the request of the administrator's
 * browser, with the IP address. Any "*.amazonaws.com" host passed the old
 * check, so a bucket of another account could log that request.
 *
 * Without NEXT_PUBLIC_S3_PUBLIC_BASE_URL, no photo loads.
 */
export function isStoredImageUrl(
  value: unknown,
  base: string | undefined = process.env.NEXT_PUBLIC_S3_PUBLIC_BASE_URL,
): value is string {
  if (typeof value !== "string" || !base?.startsWith("https://")) return false;

  const prefix = `${base.replace(/\/+$/, "")}/locations/`;
  return value.startsWith(prefix) && STORED_KEY.test(value.slice(prefix.length));
}
