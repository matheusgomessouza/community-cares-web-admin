import { CheckCheck, CircleAlert, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonClasses } from "@/components/Site/buttonClasses";
import { Link } from "@/i18n/navigation";

const bar = "rounded bg-neutral-200 motion-safe:animate-pulse";

export function QueueSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <div className="min-w-0 flex-1 overflow-hidden rounded-md border border-line bg-surface-raised">
        <div className="h-11 border-b border-line bg-surface-sunken" />
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex h-[68px] items-center gap-3 border-b border-line px-4 last:border-b-0">
            <div className={`h-9 w-9 shrink-0 rounded-sm ${bar}`} />
            <div className="flex flex-1 flex-col gap-2">
              <div className={`h-3.5 w-[150px] max-w-full ${bar}`} />
              <div className={`h-3 w-[100px] max-w-full ${bar}`} />
            </div>
            <div className={`hidden h-[26px] w-[90px] rounded-full md:block ${bar}`} />
            <div className={`h-7 w-16 rounded-sm ${bar}`} />
          </div>
        ))}
      </div>
      <div className="w-full overflow-hidden rounded-lg border border-line bg-surface-raised xl:w-[440px] xl:shrink-0">
        <div className={`h-[200px] rounded-none ${bar}`} />
        <div className="flex flex-col gap-3 p-6">
          <div className={`h-6 w-2/3 ${bar}`} />
          <div className={`h-[26px] w-[140px] rounded-full ${bar}`} />
          <div className={`h-3 w-full ${bar}`} />
          <div className={`h-3 w-1/2 ${bar}`} />
        </div>
      </div>
    </div>
  );
}

export function QueueEmpty({ onRefresh, refreshing }: { onRefresh: () => void; refreshing: boolean }) {
  const t = useTranslations("Queue");
  return (
    <div className="flex justify-center py-16">
      <div className="flex w-full max-w-[420px] flex-col items-center gap-2 rounded-md border border-line bg-surface-sunken px-6 py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-raised">
          <CheckCheck aria-hidden="true" size={24} className="text-status-success" />
        </span>
        <h2 className="font-sans text-body font-bold text-fg">{t("empty.title")}</h2>
        <p className="max-w-[280px] font-sans text-caption text-fg-secondary">{t("empty.body")}</p>
        <button
          type="button"
          onClick={onRefresh}
          aria-disabled={refreshing}
          className={buttonClasses("secondary", "md", "mt-2 px-4 aria-disabled:cursor-wait aria-disabled:opacity-70")}
        >
          {refreshing ? t("refreshing") : t("refresh")}
        </button>
      </div>
    </div>
  );
}

export function QueueError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("Queue.error");
  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-md border border-status-danger bg-status-danger-subtle px-4 py-3.5 text-status-danger-on-subtle"
    >
      <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
      <div className="flex flex-col gap-0.5 font-sans">
        <p className="text-small font-bold">{t("title")}</p>
        <p className="text-caption">{t("body")}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 min-h-6 self-start text-caption font-bold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus"
        >
          {t("retry")}
        </button>
      </div>
    </div>
  );
}

export function QueueSessionEnded() {
  const t = useTranslations("Queue.session");
  return (
    <div role="alert" className="flex gap-2.5 rounded-md border border-line bg-surface-sunken px-4 py-3.5 text-fg">
      <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
      <div className="flex flex-col gap-0.5 font-sans">
        <p className="text-small font-bold">{t("title")}</p>
        <p className="text-caption">{t("body")}</p>
        {/* Same style as "Tentar de novo": text-fg on surface-sunken passes AA, and text-action does not (4.45:1). */}
        <Link
          href="/"
          className="mt-1 flex min-h-6 items-center self-start text-caption font-bold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus"
        >
          {t("signIn")}
        </Link>
      </div>
    </div>
  );
}

export function QueueNoMatch({ onClear }: { onClear: () => void }) {
  const t = useTranslations("Queue.noMatch");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 rounded-md border border-line bg-surface-sunken px-6 py-8 text-center"
    >
      <SearchX aria-hidden="true" size={24} className="text-fg-secondary" />
      <p className="font-sans text-body font-bold text-fg">{t("title")}</p>
      <p className="font-sans text-caption text-fg-secondary">{t("body")}</p>
      <button type="button" onClick={onClear} className={buttonClasses("secondary", "md", "mt-2 px-4")}>
        {t("clear")}
      </button>
    </div>
  );
}
