import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AdminHeader } from "@/components/Admin/AdminHeader";
import ValidationQueue from "@/components/Queue/ValidationQueue";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Queue" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
  };
}

export default async function ValidateScreen({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <AdminHeader current="queue" />
      <main
        id="main-content"
        className="flex flex-col gap-6 px-4 pb-10 pt-6 md:px-6 lg:px-10 lg:pb-12 lg:pt-8"
      >
        <ValidationQueue />
      </main>
    </>
  );
}
