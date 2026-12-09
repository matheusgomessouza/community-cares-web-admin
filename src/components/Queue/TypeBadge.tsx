import { Cross, HandHeart, House, MapPin, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

// The values come from the type field of the public submit form.
const ICONS: Record<string, LucideIcon> = {
  "community-kitchen": UtensilsCrossed,
  "solidarity-kitchen": HandHeart,
  shelter: House,
  hospital: Cross,
};

export function TypeBadge({ type }: { type: string }) {
  const t = useTranslations("Queue.types");
  const Icon = ICONS[type] ?? MapPin;
  // Locations sent before the current form can hold a free-text type.
  const label = ICONS[type] ? t(type) : type;
  return (
    <span className="inline-flex h-[26px] max-w-full items-center gap-1.5 rounded-full bg-surface-brand-tint px-2.5 font-sans text-[12px] font-semibold text-action">
      <Icon aria-hidden="true" size={13} className="shrink-0" />
      <span className="truncate">{label}</span>
    </span>
  );
}
