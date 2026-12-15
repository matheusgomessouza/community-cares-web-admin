import { screen, within } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";
import { AuthHeader, AuthShell } from "./AuthShell";

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));

describe("AuthShell", () => {
  it("shows the brand panel, the language switcher and the screen", () => {
    renderWithIntl(
      <AuthShell>
        <AuthHeader title="Entrar no painel" body="Texto" />
      </AuthShell>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Entrar no painel" })).toBeInTheDocument();
    expect(screen.getByText("Cada local conferido ajuda alguém a chegar.")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");

    // 1 switcher for the top bar below lg and 1 for the form area from lg.
    const switchers = screen.getAllByRole("group", { name: "Idioma" });
    expect(switchers).toHaveLength(2);
    expect(within(switchers[0]).getByRole("link", { name: "EN — English" })).toHaveAttribute("href", "/en/");
    expect(within(switchers[0]).getByRole("link", { name: "PT — Português (BR)" })).toHaveAttribute("aria-current", "true");
  });

  it("shows the English brand text", () => {
    renderWithIntl(<AuthShell>x</AuthShell>, { locale: "en" });

    expect(screen.getByText("Every location checked helps someone get there.")).toBeInTheDocument();
    expect(screen.getByText("Community Cares · Blumenau / SC")).toBeInTheDocument();
  });
});
