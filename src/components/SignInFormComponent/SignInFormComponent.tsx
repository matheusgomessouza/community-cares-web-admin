"use client";

import { useState } from "react";
import axios, { type AxiosError } from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { AuthHeader } from "@/components/Auth/AuthShell";
import { TextField } from "@/components/Auth/TextField";
import { textLinkClasses } from "@/components/Auth/textLinkClasses";
import { buttonClasses } from "@/components/Site/buttonClasses";
import { Link, useRouter } from "@/i18n/navigation";
import * as interfaces from "@/types/interfaces";

// Only these pages can follow the sign-in. Any other value of ?next goes to
// the queue, so a link cannot send the admin to another site.
const NEXT_PAGES = new Set(["/validate", "/admins/new"]);

function pageAfterSignIn() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && NEXT_PAGES.has(next) ? next : "/validate";
}

export default function SignInFormComponent() {
  const t = useTranslations("SignIn");
  const tv = useTranslations("Validation");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<interfaces.SignInProps>({
    resolver: zodResolver(interfaces.SignInSchema),
  });

  const router = useRouter();
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<string | null>(null);

  const signInMutation = useMutation({
    mutationFn: async (data: interfaces.SignInProps) => {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API}/admin-users/authenticate`,
        {
          username: data.username,
          password: data.password,
        }
      );
      // The route stores the token in an httpOnly cookie. The function
      // returns nothing, so the mutation state never holds the token or the
      // refresh token of the answer.
      await axios.post("/api/session", { token: response.data.token });
    },
    // The mutation holds the password in its variables. gcTime 0 and the reset
    // after each request drop it from the cache.
    gcTime: 0,
    // An expired session does not pass through "Sair", so the cache can still
    // hold the name of the admin before. The header keeps that name for good
    // (staleTime Infinity) and would show it to the new admin.
    onSuccess: () => {
      queryClient.removeQueries();
      router.push(pageAfterSignIn());
    },
    // No console.error here: the axios error holds the request body, and the
    // body holds the password.
    onError: (error) => {
      const status = (error as AxiosError).response?.status;
      setFailure(
        t(status === 401 ? "errorCredentials" : status === 429 ? "errorTooMany" : "errorFailed"),
      );
    },
  });

  const onSubmit: SubmitHandler<interfaces.SignInProps> = (data) => {
    if (signInMutation.isPending) return;
    setFailure(null);
    signInMutation.mutate(data, { onSettled: () => signInMutation.reset() });
  };

  return (
    <>
      <AuthHeader title={t("title")} body={t("body")} />
      <form method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
        <TextField
          id="username"
          type="text"
          autoComplete="username"
          label={t("username")}
          error={errors.username?.message && tv(errors.username.message)}
          {...register("username")}
        />
        <TextField
          id="password"
          type="password"
          autoComplete="current-password"
          label={t("password")}
          error={errors.password?.message && tv(errors.password.message)}
          {...register("password")}
        />
        <div className="-mt-1 flex justify-end">
          <Link href="/forgot-password" className={textLinkClasses}>
            {t("forgot")}
          </Link>
        </div>
        <button
          type="submit"
          className={buttonClasses("primary", "md", "h-12 w-full text-[15px] aria-disabled:cursor-wait aria-disabled:opacity-70")}
          aria-disabled={signInMutation.isPending}
        >
          {signInMutation.isPending ? (
            <>
              <Loader2 aria-hidden="true" size={18} className="animate-spin" />
              {t("submitting")}
            </>
          ) : (
            t("submit")
          )}
        </button>
        {failure && (
          <p role="alert" className="font-sans text-small text-fg">
            {failure}
          </p>
        )}
      </form>
    </>
  );
}
