const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-sans text-small font-semibold transition-colors duration-fast ease-standard focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

const variants = {
  primary:
    "bg-action text-fg-on-action hover:bg-action-hover active:bg-action-pressed",
  secondary:
    "border border-line-strong bg-surface-raised text-fg hover:bg-surface-sunken active:bg-neutral-200",
  danger:
    "bg-status-danger text-white hover:bg-status-danger-on-subtle active:bg-status-danger-on-subtle",
} as const;

const sizes = {
  md: "h-11 px-[14px]",
  sm: "h-10 px-4",
} as const;

// The default focus color is the action color, so a button on an action
// background needs a white ring to stay visible.
export function buttonClasses(
  variant: keyof typeof variants,
  size: keyof typeof sizes = "md",
  extra = "",
  { onAction = false }: { onAction?: boolean } = {},
) {
  const focus = onAction
    ? "focus-visible:outline-white"
    : "focus-visible:outline-line-focus";
  return `${base} ${focus} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}
