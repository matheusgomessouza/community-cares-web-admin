// Report-Only first: the browser reports each DOM sink that gets a plain
// string, and blocks nothing. The enforce waits for 0 reports in production.
export const TRUSTED_TYPES_REPORT_ONLY = "require-trusted-types-for 'script'";

type Options = {
  nonce: string;
  apiUrl?: string;
  imageBaseUrl?: string;
  development: boolean;
};

function originOf(value?: string): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy({
  nonce,
  apiUrl,
  imageBaseUrl,
  development,
}: Options): string {
  const api = originOf(apiUrl);
  const images = originOf(imageBaseUrl);

  return [
    "default-src 'self'",
    // With 'strict-dynamic', a script runs only with the nonce of this
    // response or when a script with the nonce loads it. 'self' is for old
    // browsers. The development server of Next.js needs eval.
    [
      "script-src 'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      development ? "'unsafe-eval'" : "",
    ]
      .filter(Boolean)
      .join(" "),
    // React and react-toastify write style attributes.
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", images].filter(Boolean).join(" "),
    "font-src 'self'",
    // The sign-in and the password reset call the API from the browser.
    ["connect-src 'self'", api].filter(Boolean).join(" "),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
