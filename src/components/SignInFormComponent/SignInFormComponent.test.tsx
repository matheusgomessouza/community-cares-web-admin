import { fireEvent, screen, waitFor } from "@testing-library/react";

import axios from "axios";

import { renderWithIntl } from "@/test/intl";
import { withQueryClient } from "@/test/query";
import SignInFormComponent from "./SignInFormComponent";

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("SignInFormComponent", () => {

	it("links to the forgot password page and not to a sign-up page", () => {
		renderWithIntl(withQueryClient(<SignInFormComponent />), { locale: "en" });

		expect(screen.getByRole("link", { name: "Forgot password" })).toHaveAttribute("href", "/forgot-password");
		expect(screen.getAllByRole("link")).toHaveLength(1);
	});

	it("labels the fields and shows the translated required message", async () => {
		renderWithIntl(withQueryClient(<SignInFormComponent />));

		expect(screen.getByRole("heading", { level: 1, name: "Entrar no painel" })).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

		expect(await screen.findAllByText("Campo obrigatório")).toHaveLength(2);
		expect(screen.getByLabelText("Usuário")).toHaveAttribute("aria-invalid", "true");
		expect(mockedAxios.post).not.toHaveBeenCalled();
	});

	it("sends the username and the password", async () => {
		mockedAxios.post.mockReturnValueOnce(new Promise(() => {}));
		renderWithIntl(withQueryClient(<SignInFormComponent />), { locale: "en" });

		fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
		fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

		await waitFor(() => {
			expect(mockedAxios.post).toHaveBeenCalledWith(expect.stringMatching(/\/admin-users\/authenticate$/), {
				username: "admin",
				password: "secret",
			});
		});
	});
});
