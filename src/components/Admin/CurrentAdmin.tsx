"use client";

import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useTranslations } from "next-intl";

type Admin = { name: string; username: string };

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toLocaleUpperCase("pt-BR");
}

// The header works without the name: if the request fails, the block is not
// shown and the queue and the sign-out stay usable. Below lg the header has no
// room for the avatar, and below xl the name wraps and pushes "Sair" out.
export function CurrentAdmin() {
  const t = useTranslations("Admin");
  const { data } = useQuery({
    queryKey: ["current-admin"],
    queryFn: async () => (await axios.get<{ payload: Admin }>("/api/admin/admin-users/me")).data.payload,
    retry: false,
    staleTime: Infinity,
  });

  const name = data?.name?.trim() || data?.username;
  if (!name) return null;

  return (
    <div className="hidden items-center gap-2 px-1.5 lg:flex" title={name}>
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-brand-tint font-sans text-[12px] font-bold text-action"
      >
        {initials(name)}
      </span>
      <span className="sr-only">{t("currentAdmin")}: </span>
      <span className="sr-only max-w-[160px] truncate whitespace-nowrap font-sans text-small font-semibold text-fg xl:not-sr-only">
        {name}
      </span>
    </div>
  );
}
