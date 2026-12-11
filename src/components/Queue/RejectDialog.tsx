import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type KeyboardEvent } from "react";

import { buttonClasses } from "@/components/Site/buttonClasses";

type Props = {
  name: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function RejectDialog({ name, pending, onCancel, onConfirm }: Props) {
  const t = useTranslations("Queue.dialog");
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Escape listens on the document: the dialog keeps the focus, but a click on
  // a toast or on the text can move it out of the dialog element.
  useEffect(() => {
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape" && !pending) onCancel();
    }
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [pending, onCancel]);

  useEffect(() => {
    // Cancel gets the first focus because the other action cannot be undone.
    cancelRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !dialogRef.current) return;
    const items = dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled])");
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C191799] p-4"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        // Without preventDefault, the browser moves the focus to the body
        // after onCancel returns it to the button that opened the dialog.
        event.preventDefault();
        if (!pending) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reject-title"
        aria-describedby="reject-body"
        onKeyDown={onKeyDown}
        className="w-full max-w-[480px] overflow-hidden rounded-lg border border-line bg-surface-raised"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-6">
          <h2 id="reject-title" className="pt-2 font-sans text-[20px] font-bold leading-7 text-fg">
            {t("title")}
          </h2>
          <button
            type="button"
            aria-label={t("close")}
            disabled={pending}
            onClick={onCancel}
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-fg-secondary hover:bg-surface-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-50"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <p id="reject-body" className="px-6 pb-6 font-sans text-small text-fg-secondary [overflow-wrap:anywhere]">
          {t("body", { name })}
        </p>
        <div className="flex flex-col-reverse gap-3 border-t border-line bg-surface-canvas px-6 py-4 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            disabled={pending}
            onClick={onCancel}
            className={buttonClasses("secondary", "md", "px-4 disabled:opacity-60")}
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            aria-disabled={pending}
            onClick={() => !pending && onConfirm()}
            className={buttonClasses("danger", "md", "px-4 aria-disabled:cursor-wait aria-disabled:opacity-70")}
          >
            {pending ? (
              <>
                <Loader2 aria-hidden="true" size={18} className="animate-spin" />
                {t("confirming")}
              </>
            ) : (
              t("confirm")
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
