import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";

import { mockRouter } from "@/i18n/__mocks__/navigation";
import { renderWithIntl } from "@/test/intl";
import SignInFormComponent from "./SignInFormComponent";

jest.mock("axios");
jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));
const mockedAxios = axios as jest.Mocked<typeof axios>;

let client: QueryClient;

function renderForm() {
	client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	return renderWithIntl(
		<QueryClientProvider client={client}>
			<SignInFormComponent />
		</QueryClientProvider>,
	);
}

function submit() {
	fireEvent.change(screen.getByLabelText("Usuário"), { target: { value: "admin" } });
	fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-do-admin" } });
	fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("SignInFormComponent request", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("posts the form, so the password never goes in the URL without JS", () => {
		renderForm();
		expect(screen.getByRole("button", { name: "Entrar" }).closest("form")).toHaveAttribute("method", "post");
	});

	it("shows a message for a wrong password and keeps the password out of the console and the cache", async () => {
		const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
		mockedAxios.post.mockRejectedValue({
			response: { status: 401 },
			config: { data: JSON.stringify({ password: "senha-do-admin" }) },
		});
		renderForm();

		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent("Usuário ou senha incorretos.");
		expect(JSON.stringify(consoleError.mock.calls)).not.toContain("senha-do-admin");
		await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
		consoleError.mockRestore();
	});

	it("drops the data of the session before, so the header asks for the new admin", async () => {
		mockedAxios.post.mockResolvedValue({ data: { token: "aaa.bbb.ccc" } });
		renderForm();
		client.setQueryData(["current-admin"], { name: "Admin Anterior", username: "anterior" });

		submit();

		await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith("/validate"));
		expect(client.getQueryData(["current-admin"])).toBeUndefined();
	});

	describe("page after the sign-in", () => {
		afterEach(() => window.history.replaceState(null, "", "/"));

		it.each([
			["/?next=/admins/new", "/admins/new"],
			["/?next=/validate", "/validate"],
			["/?next=https://example.com", "/validate"],
			["/?next=//example.com/admins/new", "/validate"],
			["/?next=/admins/new/../../x", "/validate"],
			["/", "/validate"],
		])("goes from %s to %s", async (url, page) => {
			window.history.replaceState(null, "", url);
			mockedAxios.post.mockResolvedValue({ data: { token: "aaa.bbb.ccc" } });
			renderForm();

			submit();

			await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith(page));
		});
	});

	it("removes the alert when the administrator tries again", async () => {
		mockedAxios.post.mockRejectedValueOnce({ response: { status: 401 } });
		mockedAxios.post.mockReturnValueOnce(new Promise(() => {}));
		renderForm();

		submit();
		expect(await screen.findByRole("alert")).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

		await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
	});

	it("shows a general message when the API fails", async () => {
		mockedAxios.post.mockRejectedValue({ response: { status: 500 } });
		renderForm();

		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível entrar. Tente de novo.");
	});

	it("gives the token to the session route, writes no cookie from the page and opens the queue", async () => {
		const setCookie = jest.spyOn(Document.prototype, "cookie", "set");
		mockedAxios.post.mockResolvedValueOnce({
			status: 200,
			data: { token: "aaa.bbb.ccc", refresh_token: "rrr.sss.ttt" },
		});
		mockedAxios.post.mockResolvedValueOnce({ status: 200, data: { ok: true } });
		renderForm();

		submit();

		await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith("/validate"));
		expect(mockedAxios.post).toHaveBeenNthCalledWith(2, "/api/session", { token: "aaa.bbb.ccc" });
		expect(setCookie).not.toHaveBeenCalled();
		await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
		setCookie.mockRestore();
	});

	it("does not open the queue when the session route fails", async () => {
		mockedAxios.post.mockResolvedValueOnce({ status: 200, data: { token: "aaa.bbb.ccc" } });
		mockedAxios.post.mockRejectedValueOnce({ response: { status: 400 } });
		renderForm();

		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível entrar. Tente de novo.");
		expect(mockRouter.push).not.toHaveBeenCalled();
	});

	it("asks to wait after too many failed sign-ins", async () => {
		mockedAxios.post.mockRejectedValue({ response: { status: 429 } });
		renderForm();

		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Muitas tentativas sem sucesso. Tente de novo em 15 minutos.",
		);
	});

	it("sends 1 request while the first one waits, and the button keeps the focus", async () => {
		mockedAxios.post.mockReturnValue(new Promise(() => {}));
		renderForm();

		submit();
		const button = await screen.findByRole("button", { name: "Entrando…" });
		button.focus();
		fireEvent.click(button);
		// handleSubmit is async: wait, or a second request would arrive after the check.
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(mockedAxios.post).toHaveBeenCalledTimes(1);
		expect(button).toHaveAttribute("aria-disabled", "true");
		expect(button).not.toBeDisabled();
		expect(button).toHaveFocus();
	});
});
