/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from "react-dom/server";

import { moveResetTokenScript } from "@/lib/reset-token-script";

jest.mock("next/headers", () => ({
  // Next.js 15 gives headers() and params as promises.
  headers: async () => new Headers({ "x-nonce": "bm9uY2UtMQ==" }),
}));
jest.mock("next/font/google", () => ({
  Montserrat: () => ({ variable: "font-paragraph" }),
  Shrikhand: () => ({ variable: "font-heading" }),
}));
jest.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getTranslations: async () => (key: string) => key,
  setRequestLocale: () => {},
}));
jest.mock("next-intl", () => ({
  hasLocale: (locales: string[], locale: string) => locales.includes(locale),
  NextIntlClientProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock("../providers", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock("../globals.css", () => ({}));

import LocaleLayout, { dynamic } from "./layout";

describe("LocaleLayout", () => {
  it("puts the reset token script with the nonce of the request in <head>", async () => {
    const page = await LocaleLayout({
      children: <main />,
      params: Promise.resolve({ locale: "en" }),
    });
    const html = renderToStaticMarkup(page);

    const head = html.slice(html.indexOf("<head>"), html.indexOf("</head>"));
    expect(head).toContain('<script nonce="bm9uY2UtMQ==">');
    expect(head).toContain(moveResetTokenScript);
  });

  it("answers 404 for a locale that the app does not have", async () => {
    await expect(
      LocaleLayout({ children: <main />, params: Promise.resolve({ locale: "fr" }) }),
    ).rejects.toThrow();
  });

  it("renders on each request, so each response gets its own nonce", () => {
    expect(dynamic).toBe("force-dynamic");
  });
});
