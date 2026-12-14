/**
 * @jest-environment node
 */
import { getTranslations, setRequestLocale } from "next-intl/server";

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(async () => (key: string) => key),
  setRequestLocale: jest.fn(),
}));
jest.mock("next/font/google", () => ({
  Montserrat: () => ({ variable: "font-paragraph" }),
  Shrikhand: () => ({ variable: "font-heading" }),
}));
jest.mock("../globals.css", () => ({}));

import * as forgotPassword from "./forgot-password/page";
import * as layout from "./layout";
import * as newAdmin from "./admins/new/page";
import * as resetPassword from "./reset-password/page";
import * as signIn from "./page";
import * as validate from "./validate/page";

// Next.js 15 gives params as a promise. Next.js 15 still reads it without
// await and only logs a warning, so only these tests catch a missing await.
const params = () => Promise.resolve({ locale: "en" });

describe.each([
  ["sign-in", signIn, "SignIn"],
  ["validate", validate, "Queue"],
  ["new administrator", newAdmin, "SignUp"],
  ["forgot password", forgotPassword, "ForgotPassword"],
  ["reset password", resetPassword, "ResetPassword"],
])("%s page", (_name, page, namespace) => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("reads the locale from params for the metadata", async () => {
    await page.generateMetadata({ params: params() });

    expect(getTranslations).toHaveBeenCalledWith({ locale: "en", namespace });
  });

  it("sets the request locale from params", async () => {
    await page.default({ params: params() });

    expect(setRequestLocale).toHaveBeenCalledWith("en");
  });
});

it("reads the locale from params for the layout metadata", async () => {
  jest.clearAllMocks();
  await layout.generateMetadata({ params: params() });

  expect(getTranslations).toHaveBeenCalledWith({ locale: "en", namespace: "Metadata" });
});
