import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "react-toastify";

import { renderWithIntl } from "@/test/intl";
import SignUpFormComponent from "./SignUpFormComponent";

jest.mock("axios");
jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));
jest.mock("react-toastify", () => ({
	ToastContainer: () => null,
	toast: { success: jest.fn(), error: jest.fn() },
}));
const mockedAxios = axios as jest.Mocked<typeof axios>;

function renderForm() {
	const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	return renderWithIntl(
		<QueryClientProvider client={client}>
			<SignUpFormComponent />
		</QueryClientProvider>,
	);
}

function fillAndSubmit() {
	fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Ana" } });
	fireEvent.change(screen.getByLabelText("Usuário"), { target: { value: "ana" } });
	fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "ana@example.com" } });
	fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-da-ana" } });
	fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "senha-da-ana" } });
	fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
}

describe("SignUpFormComponent request", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		document.cookie = "token=admin-token";
	});

	it("sends the admin token and clears the form after the account exists", async () => {
		mockedAxios.post.mockResolvedValue({ status: 201, data: {} });
		renderForm();

		fillAndSubmit();

		await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Conta de administrador criada."));
		expect(mockedAxios.post).toHaveBeenCalledWith(
			expect.stringMatching(/\/admin-users$/),
			{ name: "Ana", username: "ana", email: "ana@example.com", password: "senha-da-ana" },
			{ headers: { Authorization: "Bearer admin-token" } },
		);
		expect(screen.getByLabelText("Senha")).toHaveValue("");
	});

	it("shows a sign-in link when the session ended", async () => {
		mockedAxios.post.mockRejectedValue({ response: { status: 401 } });
		renderForm();

		fillAndSubmit();

		const alert = await screen.findByRole("alert");
		expect(alert).toHaveTextContent("Sua sessão terminou. Entre de novo para criar a conta.");
		expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/");
		expect(toast.error).not.toHaveBeenCalled();
		expect(screen.getByLabelText("Senha")).toHaveValue("senha-da-ana");
	});

	it("tells a user without the admin role that only an admin creates an admin", async () => {
		mockedAxios.post.mockRejectedValue({ response: { status: 403 } });
		renderForm();

		fillAndSubmit();

		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith("Só um administrador cria outra conta de administrador."),
		);
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("does not write the request, with the password, to the console", async () => {
		const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
		mockedAxios.post.mockRejectedValue({
			response: { status: 500 },
			config: { data: JSON.stringify({ password: "senha-da-ana" }) },
		});
		renderForm();

		fillAndSubmit();

		await waitFor(() => expect(toast.error).toHaveBeenCalled());
		expect(JSON.stringify(consoleError.mock.calls)).not.toContain("senha-da-ana");
		consoleError.mockRestore();
	});
});
