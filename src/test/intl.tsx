import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";

import en from "../../messages/en.json";
import ptBR from "../../messages/pt-BR.json";

const messages = { "pt-BR": ptBR, en } as const;

export function renderWithIntl(
  ui: ReactElement,
  { locale = "pt-BR", ...options }: { locale?: keyof typeof messages } & RenderOptions = {},
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {ui}
    </NextIntlClientProvider>,
    options,
  );
}
