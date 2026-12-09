import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AuthShell } from "@/components/Auth/AuthShell";
import ResetPasswordFormComponent from "@/components/ResetPasswordFormComponent/ResetPasswordFormComponent";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "ResetPassword" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
  };
}

export default function ResetPasswordScreen({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return (
    <AuthShell>
      <Suspense>
        <ResetPasswordFormComponent />
      </Suspense>
    </AuthShell>
  );
}
