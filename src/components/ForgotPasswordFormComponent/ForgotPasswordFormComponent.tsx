"use client";

import axios, { type AxiosError } from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";

import { AuthHeader } from "@/components/Auth/AuthShell";
import { TextField } from "@/components/Auth/TextField";
import { textLinkClasses } from "@/components/Auth/textLinkClasses";
import { buttonClasses } from "@/components/Site/buttonClasses";
import { Link } from "@/i18n/navigation";
import * as interfaces from "@/types/interfaces";

export default function ForgotPasswordFormComponent() {
	const t = useTranslations("ForgotPassword");
	const tv = useTranslations("Validation");
	const {
		register,
		handleSubmit,
		setFocus,
		formState: { errors },
	} = useForm<interfaces.ForgotPasswordProps>({
		resolver: zodResolver(interfaces.ForgotPasswordSchema),
	});
	const [error, setError] = useState<string | null>(null);
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [sendAgain, setSendAgain] = useState(false);

	useEffect(() => {
		if (sendAgain && !sentTo) setFocus("email");
	}, [sendAgain, sentTo, setFocus]);

	const requestMutation = useMutation({
		mutationFn: async (data: interfaces.ForgotPasswordProps) => {
			return axios.post(
				`${process.env.NEXT_PUBLIC_API}/admin-users/password-reset/request`,
				{
					email: data.email.trim().toLowerCase(),
				},
			);
		},
		onSuccess: (_response, data) => {
			setSentTo(data.email.trim().toLowerCase());
		},
		onError: (error) => {
			const status = (error as AxiosError)?.response?.status;
			setError(status === 429 ? t("tooMany") : t("failed"));
		},
	});

	const onSubmit: SubmitHandler<interfaces.ForgotPasswordProps> = (data) => {
		if (requestMutation.isPending) return;
		setError(null);
		requestMutation.mutate(data);
	};

	if (sentTo) {
		return (
			<>
				<AuthHeader
					title={t("sentTitle")}
					body={<span role="status">{t("sentBody", { email: sentTo })}</span>}
					focusOnMount
				/>
				<Link href="/" className={buttonClasses("secondary", "md", "h-12 w-full text-[15px]")}>
					{t("back")}
				</Link>
				<p className="text-center font-sans text-small text-fg-secondary">
					{t("notReceived")}{" "}
					{/* The form keeps the e-mail, so the administrator only sends it again. */}
					<button type="button" onClick={() => {
							setSendAgain(true);
							setSentTo(null);
						}} className={textLinkClasses}>
						{t("sendAgain")}
					</button>
				</p>
			</>
		);
	}

	return (
		<>
			<AuthHeader title={t("title")} body={t("body")} />
			<form method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
				<TextField
					id="email"
					type="email"
					autoComplete="email"
					label={t("email")}
					error={errors.email?.message && tv(errors.email.message)}
					{...register("email")}
				/>
				{error && (
					<p role="alert" className="font-sans text-small font-semibold text-status-danger">
						{error}
					</p>
				)}
				<button
					type="submit"
					className={buttonClasses("primary", "md", "h-12 w-full text-[15px] aria-disabled:cursor-wait aria-disabled:opacity-70")}
					aria-disabled={requestMutation.isPending}
				>
					{requestMutation.isPending ? (
						<>
							<Loader2 aria-hidden="true" size={18} className="animate-spin" />
							{t("submitting")}
						</>
					) : (
						t("submit")
					)}
				</button>
				<p className="text-center">
					<Link href="/" className={textLinkClasses}>
						{t("back")}
					</Link>
				</p>
			</form>
		</>
	);
}
