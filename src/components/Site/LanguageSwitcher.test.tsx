import { screen } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";
import { LanguageSwitcher } from "./LanguageSwitcher";

// The old switcher read the query with useSearchParams, which returns null in
// jsdom. The mock gives it a token, so a return of that code fails the test.
jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("token=tok-123"),
}));
jest.mock("@/i18n/navigation", () => {
  const actual = jest.requireActual("@/i18n/__mocks__/navigation");
  return { ...actual, usePathname: () => "/reset-password" };
});

describe("LanguageSwitcher", () => {
  it("links to the same page in the other language, without a query string", () => {
    window.history.replaceState(null, "", "/reset-password?token=tok-123");

    renderWithIntl(<LanguageSwitcher />);

    expect(screen.getByRole("link", { name: "EN — English" })).toHaveAttribute("href", "/en/reset-password");
    expect(screen.getByRole("link", { name: "PT — Português (BR)" })).toHaveAttribute("href", "/reset-password");
  });
});
