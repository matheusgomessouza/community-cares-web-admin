import type { AnchorHTMLAttributes, ReactNode } from "react";

export const mockRouter = { push: jest.fn(), replace: jest.fn() };

type Href = string | { pathname: string; query?: Record<string, string> };

function toPath(href: Href) {
  if (typeof href === "string") return href;
  const query = new URLSearchParams(href.query ?? {}).toString();
  return query ? `${href.pathname}?${query}` : href.pathname;
}

export function Link({
  href,
  locale,
  children,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: Href;
  locale?: string;
  children: ReactNode;
}) {
  const path = toPath(href);
  return (
    <a href={locale && locale !== "pt-BR" ? `/${locale}${path}` : path} {...rest}>
      {children}
    </a>
  );
}

export const useRouter = () => mockRouter;
export const usePathname = () => "/";
