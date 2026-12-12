import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";

import { mockRouter } from "@/i18n/__mocks__/navigation";
import { renderWithIntl } from "@/test/intl";
import { SignOutButton } from "./SignOutButton";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock("@/i18n/navigation", () => require("@/i18n/__mocks__/navigation"));

function renderButton() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["pending-locations"], [{ id: 1, name: "Cozinha" }]);
  renderWithIntl(
    <QueryClientProvider client={queryClient}>
      <SignOutButton />
    </QueryClientProvider>,
  );
  return queryClient;
}

describe("SignOutButton", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("removes the session, clears the cached queue and opens the sign-in", async () => {
    mockedAxios.delete.mockResolvedValue({ status: 204 });
    const queryClient = renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/"));
    expect(mockedAxios.delete).toHaveBeenCalledWith("/api/session");
    expect(queryClient.getQueryData(["pending-locations"])).toBeUndefined();
  });

  it("stays on the page and says so when the session is not removed", async () => {
    mockedAxios.delete.mockRejectedValue(new Error("Network Error"));
    const queryClient = renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível sair.");
    const retry = screen.getByRole("button", { name: "Tentar de novo" });
    expect(retry).toHaveAttribute("title", "Não foi possível sair.");
    // A visible label below lg pushed the button out of the header.
    expect(screen.getByText("Tentar de novo")).toHaveClass("sr-only", "lg:not-sr-only");
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(["pending-locations"])).toBeDefined();
  });

  it("sends 1 request when the button is pressed twice", async () => {
    mockedAxios.delete.mockReturnValue(new Promise(() => {}));
    renderButton();
    const button = screen.getByRole("button", { name: "Sair" });

    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(button).toHaveAttribute("aria-disabled", "true"));
    expect(mockedAxios.delete).toHaveBeenCalledTimes(1);
  });
});
