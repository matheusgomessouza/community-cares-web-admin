import { useTranslations } from "next-intl";

import { CurrentAdmin } from "@/components/Admin/CurrentAdmin";
import { SignOutButton } from "@/components/Admin/SignOutButton";
import { LanguageSwitcher } from "@/components/Site/LanguageSwitcher";
import { Logo } from "@/components/Site/Logo";
import { Link } from "@/i18n/navigation";

type Props = { current: "queue" | "newAdmin" };

const navLinkClasses =
  "flex h-10 items-center whitespace-nowrap rounded-md px-2 font-sans lg:px-3 text-small font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus";

export function AdminHeader({ current }: Props) {
  const t = useTranslations("Admin");
  const links = [
    { key: "queue", href: "/validate", label: t("queue") },
    { key: "newAdmin", href: "/admins/new", label: t("newAdmin") },
  ] as const;

  return (
    <header className="flex h-16 items-center gap-2 border-b border-line bg-surface-raised px-4 md:px-6 lg:gap-6">
      {/* "Sair" takes the room of the full logo: the name shows from sm, and the
          large logo from lg. */}
      <span className="sm:hidden">
        <Logo size="sm" markOnly />
      </span>
      <span className="hidden sm:block lg:hidden">
        <Logo size="sm" />
      </span>
      <span className="hidden lg:block">
        <Logo size="md" />
      </span>
      <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-surface-brand-tint px-2.5 font-sans text-[12px] font-bold text-action">
        {t("badge")}
      </span>
      <nav aria-label={t("nav")} className="hidden flex-1 gap-1 md:flex">
        {links.map((link) =>
          link.key === current ? (
            <Link
              key={link.key}
              href={link.href}
              aria-current="page"
              className={`${navLinkClasses} bg-surface-sunken text-fg`}
            >
              {link.label}
            </Link>
          ) : (
            <Link
              key={link.key}
              href={link.href}
              className={`${navLinkClasses} text-fg-secondary hover:bg-surface-sunken hover:text-fg`}
            >
              {link.label}
            </Link>
          ),
        )}
      </nav>
      <div className="ml-auto lg:hidden">
        <LanguageSwitcher compact />
      </div>
      <div className="hidden lg:block">
        <LanguageSwitcher />
      </div>
      <CurrentAdmin />
      <SignOutButton />
    </header>
  );
}
