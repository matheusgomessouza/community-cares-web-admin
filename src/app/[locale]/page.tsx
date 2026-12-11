import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AuthShell } from "@/components/Auth/AuthShell";
import SignInFormComponent from "@/components/SignInFormComponent/SignInFormComponent";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "SignIn" });
  return {
    title: t("metaTitle"),
  };
}

export default function SignInScreen({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return (
    <AuthShell>
      <SignInFormComponent />
    </AuthShell>
  );
}
