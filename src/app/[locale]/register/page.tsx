import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AuthShell } from "@/components/Auth/AuthShell";
import SignUpFormComponent from "@/components/SignUpFormComponent/SignUpFormComponent";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "SignUp" });
  return {
    title: t("metaTitle"),
  };
}

export default function RegisterScreen({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return (
    <AuthShell>
      <SignUpFormComponent />
    </AuthShell>
  );
}
