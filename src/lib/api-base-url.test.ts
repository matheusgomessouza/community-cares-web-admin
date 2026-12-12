import { apiBaseUrl } from "./api-base-url";

describe("apiBaseUrl", () => {
  it("keeps an https URL and drops a trailing slash", () => {
    expect(apiBaseUrl("https://api.example.test/", true)).toBe("https://api.example.test");
  });

  it("refuses http in production", () => {
    expect(apiBaseUrl("http://api.example.test", true)).toBeNull();
  });

  it("accepts http outside production, for the local API", () => {
    expect(apiBaseUrl("http://localhost:8088", false)).toBe("http://localhost:8088");
  });

  it.each([[undefined], [""], ["api.example.test"], ["ftp://api.example.test"], ["javascript:alert(1)"]])(
    "refuses %j",
    (value) => {
      expect(apiBaseUrl(value, false)).toBeNull();
    },
  );
});
