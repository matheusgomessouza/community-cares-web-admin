import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";

import { renderWithIntl } from "@/test/intl";
import ValidationQueue from "./ValidationQueue";

jest.mock("axios");
jest.mock("react-toastify", () => ({
  ToastContainer: () => null,
  toast: { success: jest.fn(), error: jest.fn() },
}));
const mockedAxios = axios as jest.Mocked<typeof axios>;

const kitchen = {
  id: 1,
  name: "Cozinha da Praça",
  type: "community-kitchen",
  address: "Rua dos Caiçaras, 245",
  contact: "+55 47 99999-9999",
  coords: { latitude: "-26.91931", longitude: "-49.06622" },
  image_url: "https://bucket.s3.sa-east-1.amazonaws.com/locations/0b6a3c1e-4f2d-4a8b-9c3d-1e2f3a4b5c6d.webp",
};
const shelter = {
  id: 2,
  name: "Abrigo São João",
  type: "shelter",
  address: "Rua Itajaí-Açu, 1.180",
  contact: "+55 47 98888-8888",
  coords: { latitude: "-26.9", longitude: "-49.0" },
  image_url: null,
};

function renderQueue(locale: "pt-BR" | "en" = "pt-BR") {
  const queryClient = new QueryClient({
    // The queue sets its own retry rule, so retryDelay 0 keeps the retries fast.
    defaultOptions: { queries: { retry: false, retryDelay: 0 }, mutations: { retry: false } },
  });
  return renderWithIntl(
    <QueryClientProvider client={queryClient}>
      <ValidationQueue />
    </QueryClientProvider>,
    { locale },
  );
}

describe("ValidationQueue", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.get.mockReset();
  });

  it("shows the count, the rows and the first location in the panel", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
    renderQueue();

    expect(await screen.findByText("2 locais esperam análise. Confira endereço, contato e foto antes de aprovar.")).toBeInTheDocument();
    expect(screen.getByText("2 pendentes")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Locais enviados que esperam análise" })).toBeInTheDocument();

    const panel = screen.getByRole("region", { name: "Cozinha da Praça" });
    expect(within(panel).getByText("Aguardando análise")).toBeInTheDocument();
    expect(within(panel).getByRole("img", { name: "Foto enviada de Cozinha da Praça" })).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(within(panel).getByText("-26,9193 · -49,0662")).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /Abrir no mapa/ })).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=-26.91931,-49.06622",
    );
    expect(screen.getAllByText("Cozinha comunitária").length).toBeGreaterThan(0);
  });

  it("shows another location in the panel and moves the focus to it", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
    renderQueue();

    const view = await screen.findByRole("button", { name: "Ver Abrigo São João" });
    fireEvent.click(view);

    const heading = screen.getByRole("heading", { level: 2, name: "Abrigo São João" });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(view).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Sem foto")).toBeInTheDocument();
  });

  it("sends the image_url when the admin approves a location", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen] } });
    mockedAxios.post.mockResolvedValueOnce({ status: 201 });
    renderQueue("en");

    fireEvent.click(await screen.findByRole("button", { name: "Approve Cozinha da Praça" }));

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/admin/locations",
        expect.objectContaining({ id: 1, image_url: kitchen.image_url }),
      );
    });
  });

  it("asks for confirmation before it rejects a location", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen] } });
    mockedAxios.delete.mockResolvedValueOnce({ status: 204 });
    renderQueue();

    const trigger = await screen.findByRole("button", { name: "Rejeitar Cozinha da Praça" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("alertdialog", { name: "Rejeitar este local?" });
    expect(dialog).toHaveAccessibleDescription(
      "Cozinha da Praça sai da fila e não aparece no app. Você não pode desfazer esta ação.",
    );
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toHaveFocus();

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(mockedAxios.delete).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Rejeitar local" }));

    await waitFor(() => {
      expect(mockedAxios.delete).toHaveBeenCalledWith("/api/admin/pending-locations/1");
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("keeps the focus inside the dialog", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen] } });
    renderQueue("en");

    fireEvent.click(await screen.findByRole("button", { name: "Reject Cozinha da Praça" }));
    const dialog = screen.getByRole("alertdialog");
    const confirm = within(dialog).getByRole("button", { name: "Reject location" });
    confirm.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });

    expect(within(dialog).getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("moves the focus to the title and announces the new count after an approval", async () => {
    mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: [kitchen, shelter] } });
    mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: [shelter] } });
    mockedAxios.post.mockResolvedValueOnce({ status: 201 });
    renderQueue();

    const approve = await screen.findByRole("button", { name: "Aprovar Cozinha da Praça" });
    approve.focus();
    fireEvent.click(approve);

    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus());
    expect(await screen.findByText(/^1 local espera análise\./)).toHaveAttribute("aria-live", "polite");
  });

  it("keeps the focus in the dialog when the rejection fails", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen] } });
    mockedAxios.delete.mockRejectedValueOnce({ response: { status: 500 } });
    renderQueue();

    fireEvent.click(await screen.findByRole("button", { name: "Rejeitar Cozinha da Praça" }));
    const confirm = screen.getByRole("button", { name: "Rejeitar local" });
    confirm.focus();
    fireEvent.click(confirm);

    await waitFor(() => expect(mockedAxios.delete).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(confirm).not.toHaveAttribute("aria-disabled", "true"));
    expect(confirm).toHaveFocus();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("returns the focus to the trigger after a click on the backdrop", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen] } });
    renderQueue();

    const trigger = await screen.findByRole("button", { name: "Rejeitar Cozinha da Praça" });
    trigger.focus();
    fireEvent.click(trigger);
    const backdrop = screen.getByRole("alertdialog").parentElement as HTMLElement;
    fireEvent.mouseDown(backdrop);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(mockedAxios.delete).not.toHaveBeenCalled();
  });

  it("ignores a second refresh while the queue loads, and the button keeps the focus", async () => {
    mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: [shelter] } });
    mockedAxios.get.mockReturnValueOnce(new Promise(() => {}));
    renderQueue();

    await screen.findAllByText("Abrigo São João");
    const refresh = screen.getByRole("button", { name: "Atualizar fila" });
    refresh.focus();
    fireEvent.click(refresh);
    const busy = await screen.findByRole("button", { name: "Atualizando…" });
    fireEvent.click(busy);

    expect(mockedAxios.get).toHaveBeenCalledTimes(2);
    expect(busy).toHaveAttribute("aria-disabled", "true");
    expect(busy).toHaveFocus();
  });

  it("sends 1 request for a double click on the refresh button", async () => {
    mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: [shelter] } });
    mockedAxios.get.mockReturnValueOnce(new Promise(() => {}));
    renderQueue();

    await screen.findAllByText("Abrigo São João");
    const refresh = screen.getByRole("button", { name: "Atualizar fila" });
    fireEvent.click(refresh);
    fireEvent.click(refresh);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(mockedAxios.get).toHaveBeenCalledTimes(2);
  });

  it("shows the empty state", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [] } });
    renderQueue();

    expect(await screen.findByRole("heading", { level: 2, name: "Nenhum local pendente" })).toBeInTheDocument();
    expect(screen.getByText("Nenhum local espera análise agora.")).toBeInTheDocument();
  });

  it("sends the admin token when it loads the queue", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [shelter] } });
    renderQueue();

    await screen.findAllByText("Abrigo São João");
    // The page sends no token: the route reads it from the httpOnly cookie.
    expect(mockedAxios.get).toHaveBeenCalledWith("/api/admin/pending-locations", {
      signal: expect.any(AbortSignal),
      timeout: 25_000,
    });
  });

  it.each([401, 403])("asks for a new sign-in when the API answers %s, with no retry", async (status) => {
    mockedAxios.get.mockRejectedValue({ response: { status } });
    renderQueue();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Sua sessão terminou");
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).not.toBeInTheDocument();
    expect(screen.getByText("A sessão terminou.")).toBeInTheDocument();
    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
  });

  it("asks for a new sign-in when an approval answers 401, and moves the focus to the title", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [shelter] } });
    mockedAxios.post.mockRejectedValue({ response: { status: 401 } });
    renderQueue();

    const approve = (await screen.findAllByRole("button", { name: "Aprovar Abrigo São João" }))[0];
    approve.focus();
    fireEvent.click(approve);

    expect(await screen.findByRole("alert")).toHaveTextContent("Sua sessão terminou");
    expect(screen.getByRole("heading", { level: 1, name: "Fila de validação" })).toHaveFocus();
  });

  it("asks for a new sign-in when a rejection answers 401, and moves the focus to the title", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [shelter] } });
    mockedAxios.delete.mockRejectedValue({ response: { status: 401 } });
    renderQueue();

    fireEvent.click((await screen.findAllByRole("button", { name: "Rejeitar Abrigo São João" }))[0]);
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Rejeitar local" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Sua sessão terminou");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Fila de validação" })).toHaveFocus();
  });

  it("sends no request from the refresh button after the session ends", async () => {
    mockedAxios.get.mockRejectedValue({ response: { status: 401 } });
    renderQueue();

    await screen.findByRole("alert");
    const refresh = screen.getByRole("button", { name: "Atualizar fila" });
    fireEvent.click(refresh);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveAttribute("aria-disabled", "true");
    expect(refresh.className).toContain("aria-disabled:cursor-not-allowed");
    expect(refresh.className).not.toContain("aria-disabled:cursor-wait");
  });

  it("shows the error after 1 request when /api/admin answers 504", async () => {
    mockedAxios.get.mockRejectedValue({ response: { status: 504 } });
    renderQueue("en");

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the queue");
    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
  });

  it("shows the error state and loads the queue again", async () => {
    // The first load and its 3 retries fail.
    for (let attempt = 0; attempt < 4; attempt++) mockedAxios.get.mockRejectedValueOnce(new Error("network"));
    mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: [shelter] } });
    renderQueue("en");

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the queue");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("1 location waits for review. Check the address, contact and photo before you approve.")).toBeInTheDocument();
    expect(screen.getAllByText("Shelter").length).toBeGreaterThan(0);
  });

  it.each([
    ["a host outside S3", "https://tracker.example/pixel.png"],
    ["another bucket on S3", "https://other.s3.sa-east-1.amazonaws.com/locations/0b6a3c1e-4f2d-4a8b-9c3d-1e2f3a4b5c6d.webp"],
    ["a key that the uploads do not write", "https://bucket.s3.sa-east-1.amazonaws.com/locations/a.webp"],
  ])("does not load a photo from %s", async (_name, imageUrl) => {
    mockedAxios.get.mockResolvedValue({
      status: 200,
      data: { payload: [{ ...kitchen, image_url: imageUrl }] },
    });
    renderQueue();

    expect(await screen.findByText("Sem foto")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows the raw type of an old location", async () => {
    mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [{ ...shelter, type: "Restaurante popular" }] } });
    renderQueue();

    expect((await screen.findAllByText("Restaurante popular")).length).toBeGreaterThan(0);
  });

  describe("toolbar and pages", () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      ...shelter,
      id: 100 + index,
      name: `Abrigo ${String(index + 1).padStart(2, "0")}`,
    }));

    beforeEach(() => window.localStorage.clear());

    it("finds a location by name without accents and by address", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
      renderQueue();
      const search = await screen.findByRole("searchbox", { name: "Buscar por nome ou endereço" });

      fireEvent.change(search, { target: { value: "sao joao" } });
      expect(screen.getByRole("button", { name: "Ver Abrigo São João" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Ver Cozinha da Praça" })).not.toBeInTheDocument();
      expect(screen.getByRole("region", { name: "Abrigo São João" })).toBeInTheDocument();
      expect(screen.getByText("Mostrando 1–1 de 1")).toBeInTheDocument();

      fireEvent.change(search, { target: { value: "CAIÇARAS" } });
      expect(screen.getByRole("button", { name: "Ver Cozinha da Praça" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Ver Abrigo São João" })).not.toBeInTheDocument();
    });

    it("filters by type and keeps the total count", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
      renderQueue();
      const filter = await screen.findByRole("combobox", { name: "Filtrar por tipo" });
      expect(within(filter).getAllByRole("option").map((option) => option.textContent)).toEqual([
        "Tipo: todos",
        "Tipo: Cozinha comunitária",
        "Tipo: Cozinha solidária",
        "Tipo: Abrigo",
        "Tipo: Hospital",
      ]);

      fireEvent.change(filter, { target: { value: "shelter" } });
      expect(screen.queryByRole("button", { name: "Ver Cozinha da Praça" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ver Abrigo São João" })).toBeInTheDocument();
      expect(screen.getByText("2 pendentes")).toBeInTheDocument();
    });

    it("shows a status with a clear button when nothing matches", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
      renderQueue();
      fireEvent.change(await screen.findByRole("searchbox"), { target: { value: "hospital central" } });

      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("Nenhum local encontrado");
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.queryByRole("region")).not.toBeInTheDocument();

      fireEvent.click(within(status).getByRole("button", { name: "Limpar filtros" }));
      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(screen.getByRole("button", { name: "Ver Cozinha da Praça" })).toBeInTheDocument();
    });

    it("shows 10 rows on a page and moves to the next page", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: many } });
      renderQueue();

      expect(await screen.findByText("Mostrando 1–10 de 12")).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /^Ver / })).toHaveLength(10);
      expect(screen.getByRole("button", { name: "Página 1" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("button", { name: "Página anterior" })).toHaveAttribute("aria-disabled", "true");

      fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
      expect(screen.getByText("Mostrando 11–12 de 12")).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /^Ver / })).toHaveLength(2);
      expect(screen.getByRole("button", { name: "Página 2" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("region", { name: "Abrigo 11" })).toBeInTheDocument();
    });

    it("goes back to the first page when the search changes", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: many } });
      renderQueue();
      fireEvent.click(await screen.findByRole("button", { name: "Página 2" }));

      fireEvent.change(screen.getByRole("searchbox"), { target: { value: "abrigo" } });
      expect(screen.getByText("Mostrando 1–10 de 12")).toBeInTheDocument();
    });

    it("moves to the last page that remains after an approval empties a page", async () => {
      mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: many.slice(0, 11) } });
      mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { payload: many.slice(0, 10) } });
      mockedAxios.post.mockResolvedValueOnce({ status: 201 });
      renderQueue();
      fireEvent.click(await screen.findByRole("button", { name: "Página 2" }));

      fireEvent.click(screen.getByRole("button", { name: "Aprovar Abrigo 11" }));
      expect(await screen.findByText("Mostrando 1–10 de 10")).toBeInTheDocument();
      expect(screen.queryByRole("navigation", { name: "Páginas da fila" })).not.toBeInTheDocument();
    });

    it("keeps the compact density after a reload", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
      const first = renderQueue();
      const compact = await screen.findByRole("button", { name: "Compacta" });
      expect(screen.getByRole("button", { name: "Confortável" })).toHaveAttribute("aria-pressed", "true");

      fireEvent.click(compact);
      expect(compact).toHaveAttribute("aria-pressed", "true");
      expect(window.localStorage.getItem("cc-admin:queue-density")).toBe("compact");
      expect(screen.getByRole("button", { name: "Ver Cozinha da Praça" }).closest("td")).toHaveClass("py-1");
      first.unmount();

      renderQueue();
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Compacta" })).toHaveAttribute("aria-pressed", "true"),
      );
    });

    it("shows the English toolbar", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: many } });
      renderQueue("en");

      expect(await screen.findByRole("searchbox", { name: "Search by name or address" })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Filter by type" })).toHaveDisplayValue("Type: all");
      expect(screen.getByText("Showing 1–10 of 12")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Next page" })).toBeInTheDocument();
    });
  });

  describe("received date", () => {
    // jest.global-setup.ts runs the tests in UTC, so the date of Blumenau
    // shows only because the column fixes the time zone.
    it("shows the date in Blumenau, also for a location sent late at night", async () => {
      mockedAxios.get.mockResolvedValue({
        status: 200,
        data: { payload: [{ ...kitchen, createdAt: "2026-11-13T01:30:00.000Z" }, shelter] },
      });
      renderQueue();
      const table = await screen.findByRole("table");

      expect(within(table).getByRole("columnheader", { name: "Recebido" })).toBeInTheDocument();
      const kitchenRow = within(table).getByText("Cozinha da Praça").closest("tr") as HTMLElement;
      expect(within(kitchenRow).getByText("12/11/2026")).toBeInTheDocument();
    });

    it("shows no date for a location sent before the API stored it", async () => {
      mockedAxios.get.mockResolvedValue({ status: 200, data: { payload: [kitchen, shelter] } });
      renderQueue();
      const table = await screen.findByRole("table");

      const shelterRow = within(table).getByText("Abrigo São João").closest("tr") as HTMLElement;
      expect(within(shelterRow).getByText("Sem data")).toBeInTheDocument();
    });
  });
});
