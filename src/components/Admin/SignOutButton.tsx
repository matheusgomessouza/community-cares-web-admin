"use client";

import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Loader2, LogOut, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { buttonClasses } from "@/components/Site/buttonClasses";
import { useRouter } from "@/i18n/navigation";

// Each admin tab with the header listens here. The cookie is gone for every
// tab, but another tab kept the queue on screen until its next request.
const SESSION_CHANNEL = "admin-session";

export function SignOutButton() {
  const t = useTranslations("Admin");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const tabs = new BroadcastChannel(SESSION_CHANNEL);
    tabs.onmessage = () => {
      queryClient.clear();
      router.replace("/");
    };
    channel.current = tabs;
    return () => {
      tabs.close();
      channel.current = null;
    };
  }, [queryClient, router]);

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
    // A channel does not get its own messages, so this tab does not run twice.
    channel.current?.postMessage("signed-out");
    router.replace("/");
  }

  return (
    <>
      <button
        type="button"
        onClick={signOut}
        aria-disabled={pending}
        title={failed ? t("signOutFailed") : undefined}
        className={buttonClasses(
          "secondary",
          "sm",
          `shrink-0 px-3 aria-disabled:cursor-wait aria-disabled:opacity-70 ${failed ? "!border-status-danger" : ""}`,
        )}
      >
        {pending ? (
          <Loader2 aria-hidden="true" size={16} className="animate-spin" />
        ) : failed ? (
          <TriangleAlert aria-hidden="true" size={16} className="text-status-danger" />
        ) : (
          <LogOut aria-hidden="true" size={16} />
        )}
        {/* The label stays hidden below lg also after a failure: the header has
            no room for the text, and the icon and the border show the failure. */}
        <span className="sr-only lg:not-sr-only">{failed ? t("signOutRetry") : t("signOut")}</span>
      </button>
      <span role="alert" className="sr-only">
        {failed ? t("signOutFailed") : ""}
      </span>
    </>
  );
}
