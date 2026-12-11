import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";

import { renderWithIntl } from "@/test/intl";
import ForgotPasswordFormComponent from "./ForgotPasswordFormComponent";

jest.mock("axios");
jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));
const mockedAxios = axios as jest.Mocked<typeof axios>;

function renderComponent(locale: "pt-BR" | "en" = "en") {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});

	return renderWithIntl(
		<QueryClientProvider client={queryClient}>
			<ForgotPasswordFormComponent />
		</QueryClientProvider>,
		{ locale },
	);
}

function submit(email: string) {
	fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
	fireEvent.click(screen.getByRole("button", { name: "Send link" }));
}

describe("ForgotPasswordFormComponent", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("posts the form and sends 1 request while the first one waits", async () => {
		mockedAxios.post.mockReturnValue(new Promise(() => {}));
		renderComponent();
		expect(screen.getByRole("button", { name: "Send link" }).closest("form")).toHaveAttribute("method", "post");

		submit("admin@example.com");
		await waitFor(() => expect(mockedAxios.post).toHaveBeenCalledTimes(1));
		fireEvent.submit(screen.getByLabelText("Email").closest("form") as HTMLFormElement);

		await waitFor(() =>
			expect(screen.getByRole("button", { name: /Send/ })).toHaveAttribute("aria-disabled", "true"),
		);
		expect(mockedAxios.post).toHaveBeenCalledTimes(1);
	});

	it("shows a validation error for an invalid email", async () => {
		renderComponent();
		submit("not-an-email");

		expect(await screen.findByText("Invalid email address")).toBeInTheDocument();
		expect(mockedAxios.post).not.toHaveBeenCalled();
	});

	it("shows the check your email screen after the request", async () => {
		mockedAxios.post.mockResolvedValue({ status: 202, data: {} });
		renderComponent();
		submit(" Admin@Example.org ");

		const heading = await screen.findByRole("heading", { level: 1, name: "Check your email" });
		await waitFor(() => expect(heading).toHaveFocus());
		expect(screen.getByRole("status")).toHaveTextContent("If the email admin@example.org has an account");
		expect(mockedAxios.post).toHaveBeenCalledWith(
			expect.stringContaining("/admin-users/password-reset/request"),
			{ email: "admin@example.org" },
		);
		expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/");
	});

	it("returns to the form with the email after send again", async () => {
		mockedAxios.post.mockResolvedValue({ status: 202, data: {} });
		renderComponent();
		submit("admin@example.org");

		fireEvent.click(await screen.findByRole("button", { name: "Send again" }));

		expect(screen.getByLabelText("Email")).toHaveValue("admin@example.org");
		await waitFor(() => expect(screen.getByLabelText("Email")).toHaveFocus());
	});

	it("shows the rate limit message", async () => {
		mockedAxios.post.mockRejectedValue({ response: { status: 429 } });
		renderComponent();
		submit("admin@example.org");

		expect(await screen.findByRole("alert")).toHaveTextContent("Too many attempts. Try again in a few minutes.");
	});

	it("shows the Portuguese text", () => {
		renderComponent("pt-BR");

		expect(screen.getByRole("heading", { level: 1, name: "Esqueci a senha" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Enviar link" })).toBeInTheDocument();
	});
});
