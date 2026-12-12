import { HeartHandshake } from "lucide-react";

// Below 360 px the mobile header has no room for the wordmark next to the
// language switcher and the menu button, so the small logo shows the mark only.
const sizes = {
  sm: { gap: "gap-2", mark: "h-7 w-7 rounded-[8px]", icon: 16, word: "text-base max-[359px]:sr-only" },
  md: { gap: "gap-2.5", mark: "h-8 w-8 rounded-[9px]", icon: 18, word: "text-[20px]" },
  lg: { gap: "gap-2.5", mark: "h-9 w-9 rounded-[10px]", icon: 20, word: "text-[24px]" },
} as const;

export function Logo({
  size = "md",
  inverse = false,
  markOnly = false,
}: {
  size?: keyof typeof sizes;
  inverse?: boolean;
  // The name stays as text for a screen reader.
  markOnly?: boolean;
}) {
  const s = sizes[size];
  return (
    <span className={`flex items-center ${s.gap}`}>
      <span
        className={`flex shrink-0 items-center justify-center bg-brand-500 text-white ${s.mark}`}
        aria-hidden="true"
      >
        <HeartHandshake size={s.icon} strokeWidth={2} />
      </span>
      <span
        className={`whitespace-nowrap font-brand leading-none ${markOnly ? "sr-only" : s.word} ${inverse ? "text-fg-on-inverse" : "text-neutral-900"}`}
      >
        Community Cares
      </span>
    </span>
  );
}
