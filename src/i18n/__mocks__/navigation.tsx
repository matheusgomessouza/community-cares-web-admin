import type { AnchorHTMLAttributes, ReactNode } from "react";

export const mockRouter = { push: jest.fn(), replace: jest.fn() };

export function Link({
  href,
  locale,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; locale?: string; children: ReactNode }) {
  return (
    <a href={locale && locale !== "pt-BR" ? `/${locale}${href}` : href} {...rest}>
      {children}
    </a>
  );
}

export const useRouter = () => mockRouter;
export const usePathname = () => "/";
