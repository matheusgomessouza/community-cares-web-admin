import { Check, Clock3, ExternalLink, ImageOff, Loader2, MapPin, Phone } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { forwardRef } from "react";

import { textLinkClasses } from "@/components/Auth/textLinkClasses";
import { buttonClasses } from "@/components/Site/buttonClasses";
import * as interfaces from "@/types/interfaces";
import { TypeBadge } from "./TypeBadge";

const CHECKLIST = ["address", "contact", "photo"] as const;

// The submitter controls image_url. A foreign host would get the request of the
// administrator's browser, with the IP address, so only an https URL on S3 loads.
function isS3Url(value?: string | null): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".amazonaws.com");
  } catch {
    return false;
  }
}

type Props = {
  location: interfaces.PendingLocationsProps;
  busy: boolean;
  approving: boolean;
  onApprove: () => void;
  onReject: () => void;
};

export const DetailPanel = forwardRef<HTMLHeadingElement, Props>(function DetailPanel(
  { location, busy, approving, onApprove, onReject },
  headingRef,
) {
  const t = useTranslations("Queue.detail");
  const format = useFormatter();
  const latitude = Number(location.coords?.latitude);
  const longitude = Number(location.coords?.longitude);
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude);
  const coordinate = (value: number) =>
    format.number(value, { minimumFractionDigits: 4, maximumFractionDigits: 4 });

  return (
    <section
      aria-labelledby="detail-title"
      className="w-full self-start overflow-hidden rounded-lg border border-line bg-surface-raised xl:sticky xl:top-6 xl:w-[440px] xl:shrink-0"
    >
      <div className="relative flex h-[200px] items-center justify-center bg-neutral-100">
        {isS3Url(location.image_url) ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/image needs a fixed list of hosts, and the bucket host is not in the admin config.
          <img
            src={location.image_url}
            alt={t("photoAlt", { name: location.name })}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <span className="flex flex-col items-center gap-1.5 font-sans text-caption text-fg-secondary">
            <ImageOff aria-hidden="true" size={24} />
            {t("noPhoto")}
          </span>
        )}
        <span className="absolute left-3 top-3 inline-flex h-[26px] items-center gap-1.5 rounded-full bg-status-warning-subtle px-2.5 font-sans text-[12px] font-semibold text-status-warning-on-subtle">
          <Clock3 aria-hidden="true" size={13} />
          {t("status")}
        </span>
      </div>

      <div className="flex flex-col gap-3.5 p-6">
        <h2
          id="detail-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-sans text-[22px] font-bold leading-7 text-fg [overflow-wrap:anywhere] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus"
        >
          {location.name}
        </h2>
        <div>
          <TypeBadge type={location.type} />
        </div>
        <p className="flex gap-2 font-sans text-[13px] leading-[1.5] text-fg-secondary">
          <MapPin aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
          <span className="[overflow-wrap:anywhere]">
            <span className="sr-only">{t("address")}: </span>
            {location.address}
          </span>
        </p>
        <p className="flex gap-2 font-sans text-[13px] leading-[1.5] text-fg-secondary">
          <Phone aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
          <span>
            <span className="sr-only">{t("contact")}: </span>
            {location.contact}
          </span>
        </p>
        {hasCoords && (
          <>
            <div className="flex h-[150px] flex-col items-center justify-center gap-1.5 rounded-md bg-neutral-100">
              <MapPin aria-hidden="true" size={28} className="text-action" />
              <p className="font-sans text-caption text-fg-secondary">
                <span className="sr-only">{t("coordinates")}: </span>
                {coordinate(latitude)} · {coordinate(longitude)}
              </p>
            </div>
            <p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${textLinkClasses} inline-flex items-center gap-1.5`}
              >
                {t("openMap")}
                <ExternalLink aria-hidden="true" size={14} />
                <span className="sr-only">{t("newTab")}</span>
              </a>
            </p>
          </>
        )}
        <div className="flex flex-col gap-2 pt-2">
          <h3 className="font-sans text-small font-bold text-fg">{t("checklistTitle")}</h3>
          <ul className="flex flex-col gap-2">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex gap-2 font-sans text-[13px] leading-[1.5] text-fg-secondary">
                <Check aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-status-success" />
                {t(`checklist.${item}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex gap-3 border-t border-line bg-surface-canvas px-6 py-4">
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => !busy && onReject()}
          className={buttonClasses("danger", "md", "flex-1 aria-disabled:cursor-not-allowed aria-disabled:opacity-60")}
        >
          {t("reject")}
        </button>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => !busy && onApprove()}
          className={buttonClasses("primary", "md", "flex-1 aria-disabled:cursor-not-allowed aria-disabled:opacity-60")}
        >
          {approving ? (
            <>
              <Loader2 aria-hidden="true" size={18} className="animate-spin" />
              {t("approving")}
            </>
          ) : (
            t("approve")
          )}
        </button>
      </div>
    </section>
  );
});
