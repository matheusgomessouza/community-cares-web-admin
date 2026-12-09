import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AuthShell } from "@/components/Auth/AuthShell";
import ForgotPasswordFormComponent from "@/components/ForgotPasswordFormComponent/ForgotPasswordFormComponent";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "ForgotPassword" });
  return {
    title: t("metaTitle"),
  };
}

export default function ForgotPasswordScreen({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return (
    <AuthShell>
      <ForgotPasswordFormComponent />
    </AuthShell>
  );
}
