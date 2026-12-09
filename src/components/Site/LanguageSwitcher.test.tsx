import { screen } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";
import { LanguageSwitcher } from "./LanguageSwitcher";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("token=tok-123"),
}));
jest.mock("@/i18n/navigation", () => {
  const actual = jest.requireActual("@/i18n/__mocks__/navigation");
  return { ...actual, usePathname: () => "/reset-password" };
});

describe("LanguageSwitcher", () => {
  it("keeps the reset token when the language changes", async () => {
    renderWithIntl(<LanguageSwitcher />);

    expect(await screen.findByRole("link", { name: "EN — English" })).toHaveAttribute(
      "href",
      "/en/reset-password?token=tok-123",
    );
    expect(screen.getByRole("link", { name: "PT — Português (BR)" })).toHaveAttribute(
      "href",
      "/reset-password?token=tok-123",
    );
  });
});
