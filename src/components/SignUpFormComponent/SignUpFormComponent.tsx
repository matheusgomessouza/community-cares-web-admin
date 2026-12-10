"use client";

import { useState } from "react";
import axios, { type AxiosError } from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useMutation } from "@tanstack/react-query";

import { authHeaders } from "@/components/Admin/authHeaders";
import { AuthHeader } from "@/components/Auth/AuthShell";
import { TextField } from "@/components/Auth/TextField";
import { textLinkClasses } from "@/components/Auth/textLinkClasses";
import { buttonClasses } from "@/components/Site/buttonClasses";
import { Link } from "@/i18n/navigation";
import * as interfaces from "@/types/interfaces";

export default function SignUpFormComponent() {
  const t = useTranslations("SignUp");
  const tv = useTranslations("Validation");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<interfaces.SignUpProps>({
    resolver: zodResolver(interfaces.SignUpSchema),
  });
  const [sessionEnded, setSessionEnded] = useState(false);

  const signUpMutation = useMutation({
    mutationFn: async (data: interfaces.SignUpProps) => {
      return axios.post(
        `${process.env.NEXT_PUBLIC_API}/admin-users`,
        {
          name: data.name,
          username: data.username,
          email: data.email,
          password: data.password,
        },
        authHeaders(),
      );
    },
    // The mutation holds the new password in its variables. gcTime 0 and the
    // reset after each request drop it from the cache.
    gcTime: 0,
    onMutate: () => setSessionEnded(false),
    onSuccess: () => {
      toast.success(t("success"));
      reset();
    },
    // No console.error here: the axios error holds the request body, and the
    // body holds the password of the new administrator.
    onError: (error) => {
      const status = (error as AxiosError).response?.status;
      if (status === 401) setSessionEnded(true);
      else toast.error(t(status === 403 ? "errorForbidden" : "error"));
    },
  });

  const onSubmit: SubmitHandler<interfaces.SignUpProps> = (data) => {
    if (signUpMutation.isPending) return;
    signUpMutation.mutate(data, { onSettled: () => signUpMutation.reset() });
  };

  const message = (key?: string) => (key ? tv(key) : undefined);

  return (
    <>
      <AuthHeader title={t("title")} body={t("body")} />
      <form method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
        <TextField
          id="name"
          type="text"
          autoComplete="name"
          label={t("name")}
          error={message(errors.name?.message)}
          {...register("name")}
        />
        <TextField
          id="username"
          type="text"
          autoComplete="username"
          label={t("username")}
          hint={t("usernameHint")}
          error={message(errors.username?.message)}
          {...register("username")}
        />
        <TextField
          id="email"
          type="email"
          autoComplete="email"
          label={t("email")}
          hint={t("emailHint")}
          error={message(errors.email?.message)}
          {...register("email")}
        />
        <TextField
          id="password"
          type="password"
          autoComplete="new-password"
          label={t("password")}
          error={message(errors.password?.message)}
          {...register("password")}
        />
        <TextField
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          label={t("confirmPassword")}
          error={message(errors.confirmPassword?.message)}
          {...register("confirmPassword")}
        />
        <button
          type="submit"
          className={buttonClasses("primary", "md", "h-12 w-full text-[15px] aria-disabled:cursor-wait aria-disabled:opacity-70")}
          aria-disabled={signUpMutation.isPending}
        >
          {signUpMutation.isPending ? (
            <>
              <Loader2 aria-hidden="true" size={18} className="animate-spin" />
              {t("submitting")}
            </>
          ) : (
            t("submit")
          )}
        </button>
        {sessionEnded && (
          <p role="alert" className="font-sans text-small text-fg">
            {t("errorSession")}{" "}
            <Link href="/" className={textLinkClasses}>
              {t("signIn")}
            </Link>
          </p>
        )}
        <ToastContainer />
      </form>
    </>
  );
}
