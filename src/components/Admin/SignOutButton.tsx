"use client";

import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Loader2, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { buttonClasses } from "@/components/Site/buttonClasses";
import { useRouter } from "@/i18n/navigation";

export function SignOutButton() {
  const t = useTranslations("Admin");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      await axios.delete("/api/session");
    } catch {
      // The cookie is still there, so the page must not look signed out.
      setPending(false);
      setFailed(true);
      return;
    }
    // The cache keeps the queue of the session, with names and addresses.
    queryClient.clear();
    router.replace("/");
  }

  return (
    <>
      <button
        type="button"
        onClick={signOut}
        aria-disabled={pending}
        className={buttonClasses("secondary", "sm", "shrink-0 px-3 aria-disabled:cursor-wait aria-disabled:opacity-70")}
      >
        {pending ? (
          <Loader2 aria-hidden="true" size={16} className="animate-spin" />
        ) : (
          <LogOut aria-hidden="true" size={16} />
        )}
        <span className={failed ? "" : "sr-only lg:not-sr-only"}>
          {failed ? t("signOutRetry") : t("signOut")}
        </span>
      </button>
      <span role="alert" className="sr-only">
        {failed ? t("signOutFailed") : ""}
      </span>
    </>
  );
}
