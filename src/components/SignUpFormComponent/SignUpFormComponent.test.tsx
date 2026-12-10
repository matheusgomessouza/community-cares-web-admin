import { fireEvent, screen } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";
import SignUpFormComponent from "./SignUpFormComponent";

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));
jest.mock("react-toastify", () => ({
	ToastContainer: () => null,
	toast: { success: jest.fn(), error: jest.fn() },
}));

const mockMutate = jest.fn();
jest.mock("@tanstack/react-query", () => ({
	useMutation: () => ({ mutate: mockMutate, isPending: false }),
}));

describe("SignUpFormComponent", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("labels the 5 fields and links the hints", () => {
		renderWithIntl(<SignUpFormComponent />);

		for (const label of ["Nome", "Usuário", "E-mail", "Senha", "Confirmar senha"]) {
			expect(screen.getByLabelText(label)).toBeInTheDocument();
		}
		expect(screen.getByLabelText("Usuário")).toHaveAccessibleDescription("Você usa o usuário para entrar.");
		expect(screen.getByRole("heading", { level: 1, name: "Novo administrador" })).toBeInTheDocument();
		expect(screen.queryByRole("link")).not.toBeInTheDocument();
	});

	it("shows the translated messages and does not send an invalid form", async () => {
		renderWithIntl(<SignUpFormComponent />, { locale: "en" });

		fireEvent.change(screen.getByLabelText("Email"), { target: { value: "wrong" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "a" } });
		fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "b" } });
		fireEvent.click(screen.getByRole("button", { name: "Create account" }));

		expect(await screen.findByText("Invalid email address")).toBeInTheDocument();
		expect(screen.getByText("The passwords do not match")).toBeInTheDocument();
		expect(screen.getAllByText("Required field")).toHaveLength(2);
		expect(mockMutate).not.toHaveBeenCalled();
	});
});
