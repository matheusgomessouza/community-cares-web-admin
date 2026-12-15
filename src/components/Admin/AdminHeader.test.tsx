import { screen, within } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";
import { AdminHeader } from "./AdminHeader";

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));
jest.mock("@/components/Site/LanguageSwitcher", () => ({ LanguageSwitcher: () => null }));
jest.mock("@/components/Admin/CurrentAdmin", () => ({ CurrentAdmin: () => null }));
jest.mock("@/components/Admin/SignOutButton", () => ({ SignOutButton: () => <button type="button">Sair</button> }));

describe("AdminHeader", () => {
	it("marks the current screen and links to the other one", () => {
		renderWithIntl(<AdminHeader current="newAdmin" />);
		const nav = within(screen.getByRole("navigation", { name: "Navegação do painel" }));

		const newAdmin = nav.getByRole("link", { name: "Novo administrador" });
		expect(newAdmin).toHaveAttribute("href", "/admins/new");
		expect(newAdmin).toHaveAttribute("aria-current", "page");

		const queue = nav.getByRole("link", { name: "Fila de validação" });
		expect(queue).toHaveAttribute("href", "/validate");
		expect(queue).not.toHaveAttribute("aria-current");
	});

	it("has the sign-out on every screen", () => {
		renderWithIntl(<AdminHeader current="queue" />);

		expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
	});
});
