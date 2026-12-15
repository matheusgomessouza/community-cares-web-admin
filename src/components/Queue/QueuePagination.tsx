import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { PAGE_SIZE, pageCount } from "./queueFilter";

const pageButton =
  "flex h-9 w-9 items-center justify-center rounded-sm font-sans text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-line-focus aria-disabled:cursor-not-allowed aria-disabled:opacity-40";

type Props = { page: number; total: number; onPage: (page: number) => void };

export function QueuePagination({ page, total, onPage }: Props) {
  const t = useTranslations("Queue.pagination");
  const pages = pageCount(total);
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-raised px-4 py-2.5">
      <p aria-live="polite" className="font-sans text-caption text-fg-secondary">
        {t("showing", { from, to, total })}
      </p>
      {pages > 1 && (
        <nav aria-label={t("label")}>
          <ul className="flex items-center gap-1">
            <li>
              <button
                type="button"
                aria-label={t("previous")}
                aria-disabled={page === 1}
                onClick={() => page > 1 && onPage(page - 1)}
                className={`${pageButton} text-fg-secondary hover:bg-surface-sunken`}
              >
                <ChevronLeft aria-hidden="true" size={16} />
              </button>
            </li>
            {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
              <li key={number}>
                <button
                  type="button"
                  aria-label={t("page", { page: number })}
                  aria-current={number === page ? "page" : undefined}
                  onClick={() => onPage(number)}
                  className={`${pageButton} ${
                    number === page ? "bg-surface-brand-tint font-bold text-action" : "font-medium text-fg-secondary hover:bg-surface-sunken"
                  }`}
                >
                  {number}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                aria-label={t("next")}
                aria-disabled={page === pages}
                onClick={() => page < pages && onPage(page + 1)}
                className={`${pageButton} text-fg-secondary hover:bg-surface-sunken`}
              >
                <ChevronRight aria-hidden="true" size={16} />
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
