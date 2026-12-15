import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/Site/LanguageSwitcher";
import { Logo } from "@/components/Site/Logo";

const eyebrow = "font-sans text-caption font-semibold uppercase tracking-[1.4px] text-fg-secondary";

// The brand panel exists only from lg. Below lg the screen keeps a top bar
// with the logo and the language switcher, and the form has no card frame.
export function AuthShell({ children }: { children: ReactNode }) {
  const t = useTranslations("Brand");

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <header className="flex h-14 items-center justify-between border-b border-line bg-surface-raised px-4 lg:hidden">
        {/* At 320 px the top bar has no room for the 360 px logo of the design. */}
        <span className="min-[360px]:hidden">
          <Logo size="sm" />
        </span>
        <span className="hidden min-[360px]:block">
          <Logo size="md" />
        </span>
        <LanguageSwitcher compact />
      </header>

      <aside className="hidden w-[560px] shrink-0 flex-col justify-between bg-surface-brand-tint p-16 lg:flex">
        <Logo size="md" />
        <div className="flex flex-col gap-4">
          <p className={eyebrow}>{t("eyebrow")}</p>
          <p className="font-brand text-display-md text-neutral-900">{t("heading")}</p>
          <p className="font-sans text-body text-fg-secondary">{t("body")}</p>
        </div>
        <p className="font-sans text-caption text-fg-secondary">Community Cares · Blumenau / SC</p>
      </aside>

      <main id="main-content" className="flex flex-1 flex-col lg:p-8">
        <div className="hidden justify-end lg:flex">
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 flex-col lg:items-center lg:justify-center">
          <div className="mx-auto flex w-full max-w-[440px] flex-col gap-5 px-5 pb-12 pt-8 md:px-0 lg:mx-0 lg:rounded-lg lg:border lg:border-line lg:bg-surface-raised lg:p-10">
            <p className={`${eyebrow} lg:hidden`}>{t("eyebrow")}</p>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export { AuthHeader } from "./AuthHeader";
