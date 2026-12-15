import { fireEvent, screen } from "@testing-library/react";

import axios from "axios";

import { renderWithIntl } from "@/test/intl";
import { withQueryClient } from "@/test/query";
import SignUpFormComponent from "./SignUpFormComponent";

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));
jest.mock("react-toastify", () => ({
	ToastContainer: () => null,
	toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("SignUpFormComponent", () => {

	it("labels the 5 fields and links the hints", () => {
		renderWithIntl(withQueryClient(<SignUpFormComponent />));

		for (const label of ["Nome", "Usuário", "E-mail", "Senha", "Confirmar senha"]) {
			expect(screen.getByLabelText(label)).toBeInTheDocument();
		}
		expect(screen.getByLabelText("Usuário")).toHaveAccessibleDescription("Você usa o usuário para entrar.");
		expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription("Use de 8 a 128 caracteres.");
		expect(screen.getByRole("heading", { level: 1, name: "Novo administrador" })).toBeInTheDocument();
		expect(screen.queryByRole("link")).not.toBeInTheDocument();
	});

	it("shows the translated messages and does not send an invalid form", async () => {
		renderWithIntl(withQueryClient(<SignUpFormComponent />), { locale: "en" });

		fireEvent.change(screen.getByLabelText("Email"), { target: { value: "wrong" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "a" } });
		fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "b" } });
		fireEvent.click(screen.getByRole("button", { name: "Create account" }));

		expect(await screen.findByText("Invalid email address")).toBeInTheDocument();
		expect(screen.getByText("The passwords do not match")).toBeInTheDocument();
		expect(screen.getAllByText("Required field")).toHaveLength(2);
		expect(mockedAxios.post).not.toHaveBeenCalled();
	});

	it.each([
		["7", "a".repeat(7), "Use pelo menos 8 caracteres"],
		["129", "a".repeat(129), "Use no máximo 128 caracteres"],
	])("refuses a password of %s characters, as the API does", async (_count, password, message) => {
		renderWithIntl(withQueryClient(<SignUpFormComponent />));

		fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Ana" } });
		fireEvent.change(screen.getByLabelText("Usuário"), { target: { value: "ana" } });
		fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "ana@example.com" } });
		fireEvent.change(screen.getByLabelText("Senha"), { target: { value: password } });
		fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: password } });
		fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

		expect(await screen.findByText(message)).toBeInTheDocument();
		expect(mockedAxios.post).not.toHaveBeenCalled();
	});
});
