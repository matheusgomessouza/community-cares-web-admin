import {
  RESET_TOKEN_KEY,
  moveResetTokenScript,
  moveResetTokenToSession,
} from "./reset-token-script";

function visit(url: string) {
  window.history.replaceState(null, "", url);
}

describe("moveResetTokenToSession", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    jest.restoreAllMocks();
  });

  afterAll(() => visit("/"));

  it("moves the token after # to the tab and clears the URL", () => {
    visit("/reset-password#token=abc-123");
    moveResetTokenToSession();
    expect(window.sessionStorage.getItem(RESET_TOKEN_KEY)).toBe("abc-123");
    expect(window.location.href).toBe("http://localhost/reset-password");
  });

  it("leaves an old link with ?token= to the component", () => {
    visit("/en/reset-password?token=old-1");
    moveResetTokenToSession();
    expect(window.sessionStorage.getItem(RESET_TOKEN_KEY)).toBeNull();
    expect(window.location.search).toBe("?token=old-1");
  });

  it("does not touch the URL of another page", () => {
    visit("/validate#token=abc");
    moveResetTokenToSession();
    expect(window.sessionStorage.getItem(RESET_TOKEN_KEY)).toBeNull();
    expect(window.location.hash).toBe("#token=abc");
  });

  it("keeps the token in the URL when the storage throws", () => {
    visit("/reset-password#token=abc");
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    moveResetTokenToSession();
    expect(window.location.hash).toBe("#token=abc");
  });

  it("does the same work as the inline script text", () => {
    visit("/reset-password#token=from-script");
    // eslint-disable-next-line no-new-func
    new Function(moveResetTokenScript)();
    expect(window.sessionStorage.getItem(RESET_TOKEN_KEY)).toBe("from-script");
    expect(window.location.hash).toBe("");
  });

  it("uses the storage key of the reset component", () => {
    expect(moveResetTokenToSession.toString()).toContain(`"${RESET_TOKEN_KEY}"`);
  });
});
