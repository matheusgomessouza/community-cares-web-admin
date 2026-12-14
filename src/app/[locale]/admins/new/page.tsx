import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AdminHeader } from "@/components/Admin/AdminHeader";
import SignUpFormComponent from "@/components/SignUpFormComponent/SignUpFormComponent";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "SignUp" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
  };
}

// Only a signed-in administrator creates another administrator. The owner
// decided this on 2026-12-09, so this screen is not on the public sign-in.
export default async function NewAdminScreen({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <AdminHeader current="newAdmin" />
      <main
        id="main-content"
        className="flex flex-col px-4 pb-10 pt-6 md:px-6 lg:px-10 lg:pb-12 lg:pt-8"
      >
        <section className="flex w-full max-w-[440px] flex-col gap-5 md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-10">
          <SignUpFormComponent />
        </section>
      </main>
    </>
  );
}
