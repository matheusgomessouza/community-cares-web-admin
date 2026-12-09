"use client";

import axios from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";

import { AuthHeader } from "@/components/Auth/AuthShell";
import { TextField } from "@/components/Auth/TextField";
import { textLinkClasses } from "@/components/Auth/textLinkClasses";
import { buttonClasses } from "@/components/Site/buttonClasses";
import { Link, useRouter } from "@/i18n/navigation";
import * as interfaces from "@/types/interfaces";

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

  const signInMutation = useMutation({
    mutationFn: async (data: interfaces.SignInProps) => {
      return axios.post(
        `${process.env.NEXT_PUBLIC_API}/admin-users/authenticate`,
        {
          username: data.username,
          password: data.password,
        }
      );
    },
    onSuccess: (response) => {
      if (response.status === 200) {
        document.cookie = `token=${response.data.token}; Secure`;
        router.push("/validate");
      }
    },
    onError: (error) => {
      console.error("Unable to perform authentication, try again.", error);
    },
  });

  const onSubmit: SubmitHandler<interfaces.SignInProps> = (data) =>
    signInMutation.mutate(data);

  return (
    <>
      <AuthHeader title={t("title")} body={t("body")} />
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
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
          className={buttonClasses("primary", "md", "h-12 w-full text-[15px] disabled:cursor-wait disabled:opacity-70")}
          disabled={signInMutation.isPending}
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
        <div aria-hidden="true" className="h-px bg-line" />
        <p className="text-center font-sans text-small text-fg-secondary">
          {t("noAccount")}{" "}
          <Link href="/register" className={textLinkClasses}>
            {t("createAccount")}
          </Link>
        </p>
      </form>
    </>
  );
}
