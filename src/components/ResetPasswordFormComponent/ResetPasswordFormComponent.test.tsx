import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import axios from "axios";
import { StrictMode } from "react";

import { renderWithIntl } from "@/test/intl";
import ResetPasswordFormComponent, { forgetToken } from "./ResetPasswordFormComponent";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));

const valid = { status: 200, data: { valid: true, expiresAt: "2026-11-05T12:30:00.000Z" } };

type Answer = () => Promise<unknown>;
let validateAnswer: Answer;
let confirmAnswer: Answer;

function isValidate(url: string) {
	return url.endsWith("/admin-users/password-reset/validate");
}

function validateCalls() {
	return mockedAxios.post.mock.calls.filter(([url]) => isValidate(url as string));
}

function confirmCalls() {
	return mockedAxios.post.mock.calls.filter(([url]) => (url as string).endsWith("/confirm"));
}

let queryClient: QueryClient;

function renderComponent(
	url = "/reset-password#token=raw-token",
	{ strict = false, state = null }: { strict?: boolean; state?: unknown } = {},
) {
	window.history.replaceState(state, "", url);
	queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});

	const page = (
		<QueryClientProvider client={queryClient}>
			<ResetPasswordFormComponent />
		</QueryClientProvider>
	);
	return renderWithIntl(strict ? <StrictMode>{page}</StrictMode> : page, { locale: "en" });
}

function fillPasswords(first: string, second = first) {
	fireEvent.change(screen.getByLabelText("New password"), { target: { value: first } });
	fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: second } });
}

describe("ResetPasswordFormComponent", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		forgetToken();
		window.sessionStorage.clear();
		validateAnswer = () => Promise.resolve(valid);
		confirmAnswer = () => new Promise(() => {});
		mockedAxios.post.mockImplementation((url: string) =>
			isValidate(url) ? validateAnswer() : confirmAnswer(),
		);
	});

	it("reads the token after #, checks it with a POST and removes it from the address bar", async () => {
		renderComponent();

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(validateCalls()).toEqual([[expect.stringContaining("/validate"), { token: "raw-token" }]]);
		expect(mockedAxios.get).not.toHaveBeenCalled();
		expect(window.location.href).not.toContain("raw-token");
		expect(window.location.pathname).toBe("/reset-password");
	});

	it("does not read a token after ?", async () => {
		renderComponent("/reset-password?token=old-token");

		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();
		expect(mockedAxios.post).not.toHaveBeenCalled();
	});

	it("keeps the token when StrictMode runs the effect twice", async () => {
		renderComponent("/reset-password#token=raw-token", { strict: true });

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(validateCalls()[0]).toEqual([expect.stringContaining("/validate"), { token: "raw-token" }]);
		expect(window.location.href).not.toContain("raw-token");
	});

	it("clears the typed password when another link changes the token", async () => {
		renderComponent("/reset-password#token=victim-token");
		await screen.findByLabelText("New password");
		fillPasswords("typed-for-victim");

		act(() => {
			window.history.replaceState(null, "", "/reset-password#token=other-token");
			window.dispatchEvent(new HashChangeEvent("hashchange"));
		});

		await waitFor(() => expect(validateCalls()).toHaveLength(2));
		await waitFor(() => expect(screen.getByLabelText("New password")).toHaveValue(""));
		expect(screen.getByLabelText("Confirm new password")).toHaveValue("");
	});

	it("checks a second link that changes only the # part of the tab", async () => {
		validateAnswer = () => Promise.reject({ response: { status: 400 } });
		renderComponent("/reset-password#token=used-token");
		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();

		validateAnswer = () => Promise.resolve(valid);
		act(() => {
			window.history.replaceState(null, "", "/reset-password#token=new-token");
			window.dispatchEvent(new HashChangeEvent("hashchange"));
		});

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(validateCalls()[1]).toEqual([expect.stringContaining("/validate"), { token: "new-token" }]);
		expect(window.location.href).not.toContain("new-token");
	});

	it("keeps the done screen when the # part changes without a token", async () => {
		confirmAnswer = () => Promise.resolve({ status: 200, data: {} });
		renderComponent();
		await screen.findByLabelText("New password");
		fillPasswords("new-password");
		fireEvent.click(screen.getByRole("button", { name: "Save password" }));
		expect(await screen.findByRole("heading", { level: 1, name: "Password changed" })).toBeInTheDocument();

		act(() => {
			window.history.replaceState(null, "", "/reset-password#main");
			window.dispatchEvent(new HashChangeEvent("hashchange"));
		});

		expect(screen.getByRole("heading", { level: 1, name: "Password changed" })).toBeInTheDocument();
		expect(validateCalls()).toHaveLength(1);
	});

	it("works with the token of the URL when the browser blocks the session storage", async () => {
		const storage = Object.getOwnPropertyDescriptor(window, "sessionStorage")!;
		Object.defineProperty(window, "sessionStorage", {
			configurable: true,
			get() {
				throw new DOMException("The site data is blocked.", "SecurityError");
			},
		});
		try {
			renderComponent();

			expect(await screen.findByLabelText("New password")).toBeInTheDocument();
			expect(validateCalls()).toEqual([[expect.stringContaining("/validate"), { token: "raw-token" }]]);
			expect(window.location.href).not.toContain("raw-token");
		} finally {
			Object.defineProperty(window, "sessionStorage", storage);
		}
	});

	it.each([
		["StrictMode runs the effect twice", false],
		["the page mounts again after a language switch", true],
	])("keeps the token when %s and the storage throws", async (_name, remount) => {
		const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("The site data is blocked.", "SecurityError");
		});
		try {
			const first = renderComponent(undefined, { strict: true });
			await screen.findByLabelText("New password");
			if (remount) {
				first.unmount();
				renderComponent("/en/reset-password");
				expect(await screen.findByLabelText("New password")).toBeInTheDocument();
			}

			expect(validateCalls().length).toBeGreaterThan(0);
			for (const call of validateCalls()) {
				expect(call).toEqual([expect.stringContaining("/validate"), { token: "raw-token" }]);
			}
		} finally {
			setItem.mockRestore();
		}
	});

	it("forgets a token that the API refuses", async () => {
		validateAnswer = () => Promise.reject({ response: { status: 400 } });
		renderComponent();

		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();
		expect(window.sessionStorage.length).toBe(0);
	});

	it("keeps the token in the tab when the API fails for another reason", async () => {
		validateAnswer = () => Promise.reject({ response: { status: 500 } });
		renderComponent();

		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();
		expect(window.sessionStorage.getItem("reset-password-token")).toBe("raw-token");
	});

	it("gives Next.js a null history state, so its router state also drops the token", async () => {
		renderComponent("/reset-password#token=raw-token", { state: { __NA: true, tree: "/reset-password#token=raw-token" } });

		await screen.findByLabelText("New password");
		expect(window.history.state).toBeNull();
	});

	it("keeps the token when the page mounts again after a language switch", async () => {
		const first = renderComponent();
		await screen.findByLabelText("New password");
		first.unmount();

		renderComponent("/en/reset-password");

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(validateCalls()).toHaveLength(2);
		expect(validateCalls()[1]).toEqual([expect.stringContaining("/validate"), { token: "raw-token" }]);
	});

	it("shows the invalid state for a 404 and does not send the token in a GET", async () => {
		validateAnswer = () => Promise.reject({ response: { status: 404 } });
		renderComponent();

		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();
		expect(mockedAxios.get).not.toHaveBeenCalled();
	});

	it("shows an invalid state when the token is missing", async () => {
		renderComponent("/reset-password");

		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();
		expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
		expect(mockedAxios.post).not.toHaveBeenCalled();
		expect(mockedAxios.get).not.toHaveBeenCalled();
	});

	it("shows an invalid state when the API rejects the token", async () => {
		validateAnswer = () => Promise.reject({ response: { status: 400 } });
		renderComponent();

		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();
		expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
		expect(mockedAxios.get).not.toHaveBeenCalled();
	});

	it("checks the token once and keeps the form when the window gets the focus again", async () => {
		let calls = 0;
		validateAnswer = () => (calls++ === 0 ? Promise.resolve(valid) : Promise.reject({ response: { status: 429 } }));
		renderComponent();
		expect(await screen.findByLabelText("New password")).toBeInTheDocument();

		act(() => {
			focusManager.setFocused(false);
			focusManager.setFocused(true);
		});
		await new Promise((resolve) => setTimeout(resolve, 50));
		focusManager.setFocused(undefined);

		expect(validateCalls()).toHaveLength(1);
		expect(screen.getByLabelText("New password")).toBeInTheDocument();
		expect(screen.queryByText("This link is invalid or expired")).not.toBeInTheDocument();
	});

	it("checks the token again when the window gets the focus after a failed first check", async () => {
		let calls = 0;
		validateAnswer = () => (calls++ === 0 ? Promise.reject({ response: { status: 500 } }) : Promise.resolve(valid));
		renderComponent();
		expect(await screen.findByText("This link is invalid or expired")).toBeInTheDocument();

		act(() => {
			focusManager.setFocused(false);
			focusManager.setFocused(true);
		});
		focusManager.setFocused(undefined);

		expect(await screen.findByLabelText("New password")).toBeInTheDocument();
		expect(validateCalls()).toHaveLength(2);
	});

	it("sends 1 request while the first one waits", async () => {
		renderComponent();

		await screen.findByLabelText("New password");
		fillPasswords("new-password");
		fireEvent.click(screen.getByRole("button", { name: "Save password" }));
		await waitFor(() => expect(confirmCalls()).toHaveLength(1));
		fireEvent.submit(screen.getByLabelText("New password").closest("form") as HTMLFormElement);
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(confirmCalls()).toHaveLength(1);
	});

	it("shows an error when the passwords do not match", async () => {
		renderComponent();

		await screen.findByLabelText("New password");
		fillPasswords("new-password", "different-password");
		fireEvent.click(screen.getByRole("button", { name: "Save password" }));

		expect(await screen.findByText("The passwords do not match")).toBeInTheDocument();
		expect(confirmCalls()).toHaveLength(0);
	});

	it("sends the token and the password and shows the done screen", async () => {
		confirmAnswer = () => Promise.resolve({ status: 200, data: {} });
		renderComponent();

		await screen.findByLabelText("New password");
		fillPasswords("new-password");
		expect(screen.getByRole("button", { name: "Save password" }).closest("form")).toHaveAttribute("method", "post");
		fireEvent.click(screen.getByRole("button", { name: "Save password" }));

		await waitFor(() => {
			expect(confirmCalls()).toEqual([
				[expect.stringContaining("/admin-users/password-reset/confirm"), { token: "raw-token", password: "new-password" }],
			]);
		});
		await waitFor(() => {
			expect(screen.getByRole("heading", { level: 1, name: "Password changed" })).toHaveFocus();
		});
		await waitFor(() => expect(queryClient.getMutationCache().getAll()).toHaveLength(0));
		expect(window.sessionStorage.length).toBe(0);
	});

	it("offers a new link when the token is missing", async () => {
		renderComponent("/reset-password");

		expect(await screen.findByRole("link", { name: "Ask for a new link" })).toHaveAttribute("href", "/forgot-password");
		expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/");
	});

	it("keeps the title while the link is checked", async () => {
		validateAnswer = () => new Promise(() => {});
		renderComponent();

		expect(screen.getByRole("heading", { level: 1, name: "Create a new password" })).toBeInTheDocument();
		expect(screen.getByRole("status")).toHaveTextContent("Checking the link");
		await waitFor(() => expect(validateCalls()).toHaveLength(1));
	});
});
