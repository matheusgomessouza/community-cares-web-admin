import { z, ZodType } from "zod";

// Each message is a key of the "Validation" namespace in messages/*.json. The
// form translates the key, so the schema stays free of language.

export interface SignInProps {
  username: string;
  password: string;
}

export const SignInSchema: ZodType<SignInProps> = z.object({
  username: z.string().min(1, { message: "required" }),
  password: z.string().min(1, { message: "required" }),
});

export interface SignUpProps {
  name: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export const SignUpSchema: ZodType<SignUpProps> = z
  .object({
    name: z.string().min(1, { message: "required" }),
    username: z.string().min(1, { message: "required" }),
    email: z
      .string()
      .min(1, { message: "required" })
      .email({ message: "invalidEmail" }),
    // The API refuses other lengths (POST /admin-users), as in the reset.
    password: z
      .string()
      .min(8, { message: "passwordMin" })
      .max(128, { message: "passwordMax" }),
    confirmPassword: z.string().min(1, { message: "required" }),
  })
  .refine((data) => data.confirmPassword === data.password, {
    message: "passwordsMismatch",
    path: ["confirmPassword"],
  });

export interface ForgotPasswordProps {
  email: string;
}

export const ForgotPasswordSchema: ZodType<ForgotPasswordProps> = z.object({
  email: z
    .string()
    .min(1, { message: "required" })
    .email({ message: "invalidEmail" }),
});

export interface ResetPasswordProps {
  password: string;
  confirmPassword: string;
}

export const ResetPasswordSchema: ZodType<ResetPasswordProps> = z
  .object({
    password: z
      .string()
      .min(8, { message: "passwordMin" })
      .max(128, { message: "passwordMax" }),
    confirmPassword: z.string().min(1, { message: "required" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "passwordsMismatch",
    path: ["confirmPassword"],
  });

export interface PendingLocationsProps {
  id: number;
  name: string;
  type: string;
  address: string;
  contact: string;
  coords: {
    latitude: string;
    longitude: string;
  };
  image_url?: string | null;
  createdAt?: string | null;
}
