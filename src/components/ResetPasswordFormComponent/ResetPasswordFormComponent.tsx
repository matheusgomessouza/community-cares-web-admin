"use client";

import axios, { type AxiosError } from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";

import { AuthHeader } from "@/components/Auth/AuthShell";
import { TextField } from "@/components/Auth/TextField";
import { textLinkClasses } from "@/components/Auth/textLinkClasses";
import { buttonClasses } from "@/components/Site/buttonClasses";
import { Link } from "@/i18n/navigation";
import { RESET_TOKEN_KEY } from "@/lib/reset-token-script";
import * as interfaces from "@/types/interfaces";

type ValidationResponse = {
	valid: boolean;
	expiresAt: string;
};

const fullButton = "h-12 w-full text-[15px]";

const resetApi = `${process.env.NEXT_PUBLIC_API}/admin-users/password-reset`;

// The reset e-mail puts the token after "#", so the request URL and the
// Vercel request log do not have it. A "?token=" link is not read: no server
// in production sent one, and its token is already in the request logs.
function readTokenFromUrl(): string | null {
	return new URLSearchParams(window.location.hash.slice(1)).get("token");
}

// The token leaves the address bar, so the URLs of the browser history do not
// keep a link that works for 30 min. The tab keeps it, because the effect runs
// twice in StrictMode and the page mounts again after a language switch: both
// read an address bar with no token.
const TOKEN_KEY = RESET_TOKEN_KEY;

// A browser that blocks site data throws on sessionStorage. The token then
// stays in this module until the tab loads another document. Without this
// copy, the second StrictMode run and a language switch found no token.
let tokenInMemory = "";

function readStoredToken(): string {
	try {
		return window.sessionStorage.getItem(TOKEN_KEY) ?? tokenInMemory;
	} catch {
		return tokenInMemory;
	}
}

function storeToken(token: string) {
	tokenInMemory = token;
	try {
		if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
		else window.sessionStorage.removeItem(TOKEN_KEY);
	} catch {
		// See tokenInMemory.
	}
}

export function forgetToken() {
	storeToken("");
}

function takeToken(): string {
	const fromUrl = readTokenFromUrl();
	if (fromUrl === null) return readStoredToken();

	storeToken(fromUrl);
	// With null, Next.js also updates the URL that usePathname and the
	// language switcher read. Its internal tree in history.state still has
	// the first URL, and no public API changes that tree.
	window.history.replaceState(null, "", window.location.pathname);
	return fromUrl;
}

async function validateToken(token: string): Promise<ValidationResponse> {
	try {
		const response = await axios.post(`${resetApi}/validate`, { token });
		return response.data;
	} catch (error) {
		// The API answers 400 for an unknown, used or expired token. A later
		// visit in this tab must not check that token again.
		if ((error as AxiosError)?.response?.status === 400) forgetToken();
		throw error;
	}
}

function InvalidLink() {
	const t = useTranslations("ResetPassword");
	return (
		<>
			<AuthHeader title={t("invalidTitle")} body={t("invalidBody")} />
			<Link href="/forgot-password" className={buttonClasses("primary", "md", fullButton)}>
				{t("requestNew")}
			</Link>
			<p className="text-center">
				<Link href="/" className={textLinkClasses}>
					{t("back")}
				</Link>
			</p>
		</>
	);
}

export default function ResetPasswordFormComponent() {
	const t = useTranslations("ResetPassword");
	const tv = useTranslations("Validation");
	// null until the page reads the address bar, which exists only in the browser.
	const [token, setToken] = useState<string | null>(null);
	const [feedback, setFeedback] = useState<string | null>(null);
	const [done, setDone] = useState(false);

	useEffect(() => {
		setToken(takeToken());

		// A second link pasted in the same tab changes only the "#" part, so the
		// page does not load again and the script in <head> does not run.
		function onHashChange() {
			if (readTokenFromUrl() === null) return;
			setDone(false);
			setFeedback(null);
			setToken(takeToken());
		}
		window.addEventListener("hashchange", onHashChange);
		return () => window.removeEventListener("hashchange", onHashChange);
	}, []);

	const validation = useQuery<ValidationResponse>({
		queryKey: ["password-reset-token", token],
		queryFn: () => validateToken(token ?? ""),
		enabled: Boolean(token),
		retry: false,
		// A refetch on each return to the tab used 1 of the 30 checks per 15 min,
		// and a 429 on that refetch hid the form of a valid link. A valid answer
		// stays fresh. A failed first check has no data, so a return to the tab
		// still checks again.
		staleTime: Infinity,
	});

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<interfaces.ResetPasswordProps>({
		resolver: zodResolver(interfaces.ResetPasswordSchema),
	});

	// A password typed for 1 link must not go to the token of another link.
	useEffect(() => {
		reset();
	}, [token, reset]);

	const resetMutation = useMutation({
		mutationFn: async (data: interfaces.ResetPasswordProps) => {
			return axios.post(`${resetApi}/confirm`, { token, password: data.password });
		},
		// The mutation holds the new password in its variables. gcTime 0 and the
		// reset after each request drop it from the cache.
		gcTime: 0,
		onSuccess: () => {
			// The form values held the new password after the done screen.
			reset();
			forgetToken();
			setDone(true);
		},
		onError: (error) => {
			const status = (error as AxiosError)?.response?.status;

			setFeedback(
				status === 429
					? t("tooMany")
					: status === 400
						? t("invalid")
						: t("failed"),
			);
		},
	});

	const onSubmit: SubmitHandler<interfaces.ResetPasswordProps> = (data) => {
		if (resetMutation.isPending) return;
		setFeedback(null);
		resetMutation.mutate(data, { onSettled: () => resetMutation.reset() });
	};

	if (done) {
		return (
			<>
				<AuthHeader
					title={t("doneTitle")}
					body={<span role="status">{t("doneBody")}</span>}
					focusOnMount
				/>
				<Link href="/" className={buttonClasses("primary", "md", fullButton)}>
					{t("signIn")}
				</Link>
			</>
		);
	}

	if (token === "") return <InvalidLink />;

	if (token === null || validation.isLoading) {
		return (
			<AuthHeader
				title={t("title")}
				body={
					<span role="status" className="inline-flex items-center gap-2">
						<Loader2 aria-hidden="true" size={18} className="animate-spin" />
						{t("checking")}
					</span>
				}
			/>
		);
	}

	if (validation.isError || !validation.data?.valid) {
		return <InvalidLink />;
	}

	return (
		<>
			<AuthHeader title={t("title")} body={t("body")} />
			<form method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
				<TextField
					id="new-password"
					type="password"
					autoComplete="new-password"
					label={t("password")}
					hint={t("passwordHint")}
					error={errors.password?.message && tv(errors.password.message)}
					{...register("password")}
				/>
				<TextField
					id="confirm-password"
					type="password"
					autoComplete="new-password"
					label={t("confirmPassword")}
					error={errors.confirmPassword?.message && tv(errors.confirmPassword.message)}
					{...register("confirmPassword")}
				/>
				{feedback && (
					<p role="alert" className="font-sans text-small font-semibold text-status-danger">
						{feedback}
					</p>
				)}
				<button
					type="submit"
					className={buttonClasses("primary", "md", `${fullButton} aria-disabled:cursor-wait aria-disabled:opacity-70`)}
					aria-disabled={resetMutation.isPending}
				>
					{resetMutation.isPending ? (
						<>
							<Loader2 aria-hidden="true" size={18} className="animate-spin" />
							{t("submitting")}
						</>
					) : (
						t("submit")
					)}
				</button>
			</form>
		</>
	);
}
