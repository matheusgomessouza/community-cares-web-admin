import { contentSecurityPolicy } from "./content-security-policy";

function directives(policy: string) {
  return Object.fromEntries(
    policy.split("; ").map((entry) => {
      const [name, ...values] = entry.split(" ");
      return [name, values];
    }),
  );
}

describe("contentSecurityPolicy", () => {
  const production = directives(
    contentSecurityPolicy({
      nonce: "bm9uY2U=",
      apiUrl: "https://api.example/v1",
      imageBaseUrl: "https://bucket.s3.sa-east-1.amazonaws.com/",
      development: false,
    }),
  );

  it("allows only scripts with the nonce, without inline or eval", () => {
    expect(production["script-src"]).toEqual([
      "'self'",
      "'nonce-bm9uY2U='",
      "'strict-dynamic'",
    ]);
  });

  it("allows eval only on the development server", () => {
    const development = directives(
      contentSecurityPolicy({ nonce: "n", development: true }),
    );
    expect(development["script-src"]).toContain("'unsafe-eval'");
  });

  it("adds the origins of the API and of the photo bucket", () => {
    expect(production["connect-src"]).toEqual(["'self'", "https://api.example"]);
    expect(production["img-src"]).toEqual([
      "'self'",
      "data:",
      "blob:",
      "https://bucket.s3.sa-east-1.amazonaws.com",
    ]);
  });

  it("ignores a URL that does not parse", () => {
    const policy = directives(
      contentSecurityPolicy({ nonce: "n", apiUrl: "not a url", development: false }),
    );
    expect(policy["connect-src"]).toEqual(["'self'"]);
  });

  it("blocks plugins, base changes, foreign forms and frames", () => {
    expect(production["object-src"]).toEqual(["'none'"]);
    expect(production["base-uri"]).toEqual(["'self'"]);
    expect(production["form-action"]).toEqual(["'self'"]);
    expect(production["frame-ancestors"]).toEqual(["'none'"]);
  });
});
