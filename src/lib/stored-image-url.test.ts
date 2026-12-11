import { isStoredImageUrl } from "./stored-image-url";

const base = "https://bucket.s3.sa-east-1.amazonaws.com";
const key = "0b6a3c1e-4f2d-4a8b-9c3d-1e2f3a4b5c6d.webp";

describe("isStoredImageUrl", () => {
  it("accepts a key of the uploads under the bucket", () => {
    expect(isStoredImageUrl(`${base}/locations/${key}`, base)).toBe(true);
    expect(isStoredImageUrl(`${base}/locations/${key}`, `${base}/`)).toBe(true);
  });

  it.each([
    ["another bucket on S3", `https://other.s3.sa-east-1.amazonaws.com/locations/${key}`],
    ["a host that ends with the bucket host", `https://x${base.slice(8)}/locations/${key}`],
    ["a path outside locations", `${base}/private/${key}`],
    ["a dot segment", `${base}/locations/../private/${key}`],
    ["an encoded dot segment", `${base}/locations/%2e%2e/${key}`],
    ["a key that the uploads do not write", `${base}/locations/a.webp`],
    ["an svg file", `${base}/locations/${key.replace("webp", "svg")}`],
    ["a query after the key", `${base}/locations/${key}?x=1`],
  ])("refuses %s", (_name, value) => {
    expect(isStoredImageUrl(value, base)).toBe(false);
  });

  it("refuses every value without an https base", () => {
    const value = `${base}/locations/${key}`;
    const saved = process.env.NEXT_PUBLIC_S3_PUBLIC_BASE_URL;
    delete process.env.NEXT_PUBLIC_S3_PUBLIC_BASE_URL;
    try {
      expect(isStoredImageUrl(value)).toBe(false);
    } finally {
      process.env.NEXT_PUBLIC_S3_PUBLIC_BASE_URL = saved;
    }
    expect(isStoredImageUrl(value, "")).toBe(false);
    expect(isStoredImageUrl(value.replace("https", "http"), base.replace("https", "http"))).toBe(false);
  });

  it("refuses a value that is not a string", () => {
    expect(isStoredImageUrl(null, base)).toBe(false);
    expect(isStoredImageUrl({ toString: () => `${base}/locations/${key}` }, base)).toBe(false);
  });

  it("reads the base from NEXT_PUBLIC_S3_PUBLIC_BASE_URL", () => {
    expect(isStoredImageUrl(`${base}/locations/${key}`)).toBe(true);
  });
});
