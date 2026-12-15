import { fireEvent, screen, waitFor } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";
import SignInFormComponent from "./SignInFormComponent";

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));

const mockMutate = jest.fn();
jest.mock("@tanstack/react-query", () => ({
	useMutation: () => ({ mutate: mockMutate, isPending: false }),
	useQueryClient: () => ({ removeQueries: jest.fn() }),
}));

describe("SignInFormComponent", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("links to the forgot password page and not to a sign-up page", () => {
		renderWithIntl(<SignInFormComponent />, { locale: "en" });

		expect(screen.getByRole("link", { name: "Forgot password" })).toHaveAttribute("href", "/forgot-password");
		expect(screen.getAllByRole("link")).toHaveLength(1);
	});

	it("labels the fields and shows the translated required message", async () => {
		renderWithIntl(<SignInFormComponent />);

		expect(screen.getByRole("heading", { level: 1, name: "Entrar no painel" })).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

		expect(await screen.findAllByText("Campo obrigatório")).toHaveLength(2);
		expect(screen.getByLabelText("Usuário")).toHaveAttribute("aria-invalid", "true");
		expect(mockMutate).not.toHaveBeenCalled();
	});

	it("sends the username and the password", async () => {
		renderWithIntl(<SignInFormComponent />, { locale: "en" });

		fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
		fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

		await waitFor(() => {
			expect(mockMutate).toHaveBeenCalledWith(
				{ username: "admin", password: "secret" },
				expect.objectContaining({ onSettled: expect.any(Function) }),
			);
		});
	});
});
