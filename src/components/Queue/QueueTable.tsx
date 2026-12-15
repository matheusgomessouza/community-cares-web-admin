import { Check, Eye, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import * as interfaces from "@/types/interfaces";
import { TypeBadge } from "./TypeBadge";

const iconButton =
  "flex h-11 w-11 items-center justify-center rounded-sm transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-line-focus aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

// The approve and reject buttons use aria-disabled, not disabled: a disabled
// button drops the keyboard focus to the page body while the request runs.
const headCell = "h-11 px-4 text-left font-sans text-[11px] font-bold tracking-[0.8px] text-fg-secondary";

// The column shows the date in Blumenau. Without a fixed time zone,
// a location sent at 22:00 shows the next day in a browser set to UTC.
function receivedDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

type Props = {
  locations: interfaces.PendingLocationsProps[];
  selectedId: number | undefined;
  busy: boolean;
  onView: (id: number) => void;
  onApprove: (location: interfaces.PendingLocationsProps) => void;
  onReject: (location: interfaces.PendingLocationsProps) => void;
  compact?: boolean;
  footer?: React.ReactNode;
};

export function QueueTable({ locations, selectedId, busy, onView, onApprove, onReject, compact = false, footer }: Props) {
  const t = useTranslations("Queue");
  const locale = useLocale();
  const cellY = compact ? "py-1" : "py-3";
  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface-raised">
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">{t("caption")}</caption>
        <thead className="bg-surface-sunken">
          <tr className="border-b border-line">
            <th scope="col" className={headCell}>
              {t("columns.location")}
            </th>
            <th scope="col" className={`${headCell} hidden w-[210px] md:table-cell`}>
              {t("columns.type")}
            </th>
            <th scope="col" className={`${headCell} hidden w-[150px] lg:table-cell`}>
              {t("columns.received")}
            </th>
            <th scope="col" className={`${headCell} w-[76px] text-right sm:w-[160px]`}>
              {t("columns.actions")}
            </th>
          </tr>
        </thead>
        <tbody>
          {locations.map((location) => {
            const selected = location.id === selectedId;
            return (
              <tr
                key={location.id}
                className={`border-b border-line last:border-b-0 ${selected ? "bg-surface-brand-tint" : ""}`}
              >
                <td className={`px-4 ${cellY}`}>
                  <p className="font-sans text-small font-bold text-fg [overflow-wrap:anywhere]">{location.name}</p>
                  <p className="truncate font-sans text-caption text-fg-secondary">{location.address}</p>
                  <div className="mt-1.5 md:hidden">
                    <TypeBadge type={location.type} />
                  </div>
                </td>
                <td className={`hidden px-4 ${cellY} md:table-cell`}>
                  <TypeBadge type={location.type} />
                </td>
                <td className={`hidden px-4 ${cellY} font-sans text-caption text-fg lg:table-cell`}>
                  {/* Locations sent before the API stored the date have none. */}
                  {location.createdAt ? (
                    receivedDate(location.createdAt, locale)
                  ) : (
                    <span className="text-fg-secondary">{t("noDate")}</span>
                  )}
                </td>
                <td className={`px-3 ${cellY}`}>
                  {/* Below sm the row keeps only the view button, and the detail panel holds approve and reject. */}
                  <div className="flex justify-end gap-0.5">
                    <button
                      type="button"
                      aria-label={t("view", { name: location.name })}
                      aria-pressed={selected}
                      onClick={() => onView(location.id)}
                      className={`${iconButton} text-fg-secondary`}
                    >
                      <Eye aria-hidden="true" size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label={t("approveRow", { name: location.name })}
                      aria-disabled={busy}
                      onClick={() => !busy && onApprove(location)}
                      className={`${iconButton} hidden text-fg-secondary sm:flex`}
                    >
                      <Check aria-hidden="true" size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label={t("rejectRow", { name: location.name })}
                      aria-disabled={busy}
                      onClick={() => !busy && onReject(location)}
                      className={`${iconButton} hidden text-status-danger sm:flex`}
                    >
                      <X aria-hidden="true" size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {footer}
    </div>
  );
}
