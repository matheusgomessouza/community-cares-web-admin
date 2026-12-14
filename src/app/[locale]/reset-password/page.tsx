import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AuthShell } from "@/components/Auth/AuthShell";
import ResetPasswordFormComponent from "@/components/ResetPasswordFormComponent/ResetPasswordFormComponent";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ResetPassword" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
  };
}

export default async function ResetPasswordScreen({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <AuthShell>
      <Suspense>
        <ResetPasswordFormComponent />
      </Suspense>
    </AuthShell>
  );
}
