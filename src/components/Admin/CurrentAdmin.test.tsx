import { screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";

import { renderWithIntl } from "@/test/intl";
import { CurrentAdmin } from "./CurrentAdmin";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

function renderBlock() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(
    <QueryClientProvider client={queryClient}>
      <CurrentAdmin />
    </QueryClientProvider>,
  );
}

describe("CurrentAdmin", () => {
  beforeEach(() => {
    mockedAxios.get.mockReset();
  });

  it("shows the name and the initials of the admin of the session", async () => {
    mockedAxios.get.mockResolvedValue({ data: { payload: { name: "Ana Teresa Souza", username: "ana" } } });
    renderBlock();

    expect(await screen.findByText("Ana Teresa Souza")).toBeInTheDocument();
    expect(screen.getByText("AS")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText(/Administrador conectado/)).toBeInTheDocument();
    expect(mockedAxios.get).toHaveBeenCalledWith("/api/admin/admin-users/me");
  });

  it("shows the username when the name is empty", async () => {
    mockedAxios.get.mockResolvedValue({ data: { payload: { name: "  ", username: "ana" } } });
    renderBlock();

    expect(await screen.findByText("ana")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("shows nothing when the request fails", async () => {
    mockedAxios.get.mockRejectedValue(new Error("401"));
    const { container } = renderBlock();

    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
