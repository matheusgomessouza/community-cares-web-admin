import { ChevronDown, Filter, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { KNOWN_TYPES, type TypeFilter } from "./queueFilter";

export type Density = "comfortable" | "compact";

const control =
  "h-11 rounded-md border border-line-strong bg-surface-raised font-sans text-small text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus";

type Props = {
  search: string;
  type: TypeFilter;
  density: Density;
  count: number;
  onSearch: (value: string) => void;
  onType: (value: TypeFilter) => void;
  onDensity: (value: Density) => void;
};

export function QueueToolbar({ search, type, density, count, onSearch, onType, onDensity }: Props) {
  const t = useTranslations("Queue");
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative w-full sm:w-[300px]">
        <Search
          aria-hidden="true"
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-secondary"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          aria-label={t("toolbar.search")}
          placeholder={t("toolbar.search")}
          maxLength={100}
          className={`${control} w-full pl-10 pr-3 placeholder:text-fg-secondary`}
        />
      </div>
      <div className="relative">
        <Filter
          aria-hidden="true"
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-secondary"
        />
        {/* A select is as wide as its longest option. field-sizing fits it to the
            chosen option, so the count stays on the toolbar row at 1440 px. */}
        <select
          value={type}
          onChange={(event) => onType(event.target.value as TypeFilter)}
          aria-label={t("toolbar.typeLabel")}
          className={`${control} cursor-pointer appearance-none pl-10 pr-9 font-semibold [field-sizing:content]`}
        >
          <option value="all">{t("toolbar.typeAll")}</option>
          {KNOWN_TYPES.map((value) => (
            <option key={value} value={value}>
              {t("toolbar.typeOption", { type: t(`types.${value}`) })}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-secondary"
        />
      </div>
      {/* The 768 px frame of the design has no density switch: the table is narrow there. */}
      <div
        role="group"
        aria-label={t("toolbar.density")}
        className="hidden gap-0.5 rounded-full bg-surface-sunken p-[3px] lg:flex"
      >
        {(["comfortable", "compact"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={density === value}
            onClick={() => onDensity(value)}
            className={`h-[38px] rounded-full px-3.5 font-sans text-[12px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus ${
              density === value ? "bg-surface-raised font-bold text-fg shadow-sm" : "font-medium text-fg-secondary"
            }`}
          >
            {t(`toolbar.${value}`)}
          </button>
        ))}
      </div>
      <p className="ml-auto font-sans text-[13px] font-semibold text-fg-secondary">{t("count", { count })}</p>
    </div>
  );
}
