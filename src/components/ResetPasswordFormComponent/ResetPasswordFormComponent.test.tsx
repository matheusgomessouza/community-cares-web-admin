import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import axios from "axios";

import { renderWithIntl } from "@/test/intl";
import ResetPasswordFormComponent from "./ResetPasswordFormComponent";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

let mockSearchParams = new URLSearchParams("token=raw-token");

jest.mock("next/navigation", () => ({
	useSearchParams: () => mockSearchParams,
}));
jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));

let queryClient: QueryClient;

function renderComponent() {
	queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});

	return renderWithIntl(
		<QueryClientProvider client={queryClient}>
			<ResetPasswordFormComponent />
		</QueryClientProvider>,
		{ locale: "en" },
	);
}

describe("ResetPasswordFormComponent", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		mockSearchParams = new URLSearchParams("token=raw-token");
	});

	it("shows an invalid state when the token is missing", () => {
		mockSearchParams = new URLSearchParams();
		renderComponent();

		expect(
			screen.getByText("This link is invalid or expired"),
		).toBeInTheDocument();
		expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
		expect(mockedAxios.get).not.toHaveBeenCalled();
	});

	it("shows an invalid state when the API rejects the token", async () => {
		mockedAxios.get.mockRejectedValue({ response: { status: 400 } });
		renderComponent();

		expect(
			await screen.findByText("This link is invalid or expired"),
		).toBeInTheDocument();
		expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
	});

	it("renders the form for a valid token", async () => {
		mockedAxios.get.mockResolvedValue({
			status: 200,
			data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" },
		});
		renderComponent();

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(screen.getByLabelText("Confirm new password")).toBeInTheDocument();
	});

	it("checks the token once and keeps the form when the window gets the focus again", async () => {
		mockedAxios.get
			.mockResolvedValueOnce({ status: 200, data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" } })
			.mockRejectedValue({ response: { status: 429 } });
		renderComponent();
		expect(await screen.findByLabelText("New password")).toBeInTheDocument();

		act(() => {
			focusManager.setFocused(false);
			focusManager.setFocused(true);
		});
		await new Promise((resolve) => setTimeout(resolve, 50));
		focusManager.setFocused(undefined);

		expect(mockedAxios.get).toHaveBeenCalledTimes(1);
		expect(screen.getByLabelText("New password")).toBeInTheDocument();
		expect(screen.queryByText("This link is invalid or expired")).not.toBeInTheDocument();
	});

	it("checks the token again when the window gets the focus after a failed first check", async () => {
		mockedAxios.get
			.mockRejectedValueOnce({ response: { status: 500 } })
			.mockResolvedValue({ status: 200, data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" } });
		renderComponent();
		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();

		act(() => {
			focusManager.setFocused(false);
			focusManager.setFocused(true);
		});
		focusManager.setFocused(undefined);

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(mockedAxios.get).toHaveBeenCalledTimes(2);
	});

	it("sends 1 request while the first one waits", async () => {
		mockedAxios.get.mockResolvedValue({
			status: 200,
			data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" },
		});
		mockedAxios.post.mockReturnValue(new Promise(() => {}));
		renderComponent();

		fireEvent.change(await screen.findByLabelText("New password"), {
			target: { value: "new-password" },
		});
		fireEvent.change(screen.getByLabelText("Confirm new password"), {
			target: { value: "new-password" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save password" }));
		await waitFor(() => expect(mockedAxios.post).toHaveBeenCalledTimes(1));
		fireEvent.submit(screen.getByLabelText("New password").closest("form") as HTMLFormElement);
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(mockedAxios.post).toHaveBeenCalledTimes(1);
	});

	it("shows an error when the passwords do not match", async () => {
		mockedAxios.get.mockResolvedValue({
			status: 200,
			data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" },
		});
		renderComponent();

		fireEvent.change(await screen.findByLabelText("New password"), {
			target: { value: "new-password" },
		});
		fireEvent.change(screen.getByLabelText("Confirm new password"), {
			target: { value: "different-password" },
		});
		fireEvent.click(
			screen.getByRole("button", { name: "Save password" }),
		);

		expect(await screen.findByText("The passwords do not match")).toBeInTheDocument();
		expect(mockedAxios.post).not.toHaveBeenCalled();
	});

	it("sends the token and the password and shows the done screen", async () => {
		mockedAxios.get.mockResolvedValue({
			status: 200,
			data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" },
		});
		mockedAxios.post.mockResolvedValue({ status: 200, data: {} });
		renderComponent();

		fireEvent.change(await screen.findByLabelText("New password"), {
			target: { value: "new-password" },
		});
		fireEvent.change(screen.getByLabelText("Confirm new password"), {
			target: { value: "new-password" },
		});
		expect(screen.getByRole("button", { name: "Save password" }).closest("form")).toHaveAttribute("method", "post");
		fireEvent.click(
			screen.getByRole("button", { name: "Save password" }),
		);

		await waitFor(() => {
			expect(mockedAxios.post).toHaveBeenCalledWith(
				expect.stringContaining(
					"/admin-users/password-reset/confirm",
				),
				{ token: "raw-token", password: "new-password" },
			);
		});
		await waitFor(() => {
			expect(screen.getByRole("heading", { level: 1, name: "Password changed" })).toHaveFocus();
		});
		await waitFor(() => expect(queryClient.getMutationCache().getAll()).toHaveLength(0));
	});
	it("offers a new link when the token is missing", () => {
		mockSearchParams = new URLSearchParams();
		renderComponent();

		expect(screen.getByRole("link", { name: "Ask for a new link" })).toHaveAttribute("href", "/forgot-password");
		expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/");
	});
	it("keeps the title while the link is checked", () => {
		mockedAxios.get.mockReturnValue(new Promise(() => {}));
		renderComponent();

		expect(screen.getByRole("heading", { level: 1, name: "Create a new password" })).toBeInTheDocument();
		expect(screen.getByRole("status")).toHaveTextContent("Checking the link");
	});
});
