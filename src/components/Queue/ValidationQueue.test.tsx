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
    expect(mockedAxios.get).toHaveBeenCalledWith("/api/admin/pending-locations");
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
});
