"use client";

import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("Language");
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={`flex items-center rounded-full bg-surface-sunken ${compact ? "p-0.5" : "p-[3px]"}`}
    >
      {routing.locales.map((option) => {
        const active = option === locale;
        return (
          <Link
            key={option}
            href={pathname}
            locale={option}
            lang={option}
            aria-label={t(option)}
            aria-current={active ? "true" : undefined}
            className={`flex items-center justify-center rounded-full font-sans text-[11px] font-bold transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-line-focus ${compact ? "h-7 px-2" : "h-8 px-2.5"} ${active ? "bg-surface-raised text-fg shadow-[0_1px_2px_rgba(26,21,18,0.08)]" : "text-fg-secondary hover:text-fg"}`}
          >
            {t(`short.${option}`)}
          </Link>
        );
      })}
    </div>
  );
}
