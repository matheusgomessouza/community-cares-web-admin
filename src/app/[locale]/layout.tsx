import type { Metadata } from "next";
import { Montserrat, Shrikhand } from "next/font/google";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { moveResetTokenScript } from "@/lib/reset-token-script";
import Providers from "../providers";
import "../globals.css";

const montserrat = Montserrat({
  variable: "--font-paragraph",
  subsets: ["latin"],
});
const shrikhand = Shrikhand({
  weight: "400",
  variable: "--font-heading",
  subsets: ["latin"],
});

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

// The middleware makes a new nonce for each request, and a page built at
// deploy time would have scripts without it.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = await getMessages();
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang={locale}>
      <head>
        <script
          nonce={nonce}
          // The browser hides the nonce attribute after parsing, so React
          // sees a different value during hydration.
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: moveResetTokenScript }}
        />
      </head>
      <body className={`${montserrat.variable} ${shrikhand.variable} min-h-screen`}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
