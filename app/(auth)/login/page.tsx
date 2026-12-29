"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClayButton, ClayInput } from "@/components/clay";
import { GoogleIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import { friendlyError, useAuth } from "@/lib/auth-context";
import { loginSchema, type LoginValues } from "@/lib/validation";
import { useToast } from "@/components/toast";
import { useOnline } from "@/lib/online";

export default function LoginPage() {
  const { signIn, signInWithGoogle } = useAuth();
  const { toast } = useToast();
  const online = useOnline();
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError("");
    setSubmitting(true);
    try {
      await signIn(values.email, values.password);
      toast("Welcome back!", "success");
    } catch (error: unknown) {
      setServerError(friendlyError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogle = async () => {
    setServerError("");
    if (!online) {
      toast(
        "Continue with Google requires an internet connection.",
        "info"
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      toast("Welcome back!", "success");
    } catch (error: unknown) {
      setServerError(friendlyError(error));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="w-full space-y-4">
      <h2
        className="text-xl font-semibold text-foreground"
        style={{ fontFamily: "var(--font-fredoka), system-ui, sans-serif" }}
      >
        Welcome back
      </h2>

      {serverError && (
        <div
          role="alert"
          className="rounded-[20px] bg-negative/10 px-3.5 py-2.5 text-xs font-medium text-negative shadow-clay-inset"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <ClayInput
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
          disabled={submitting}
        />

        <div className="relative">
          <ClayInput
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register("password")}
            disabled={submitting}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-[38px] text-inactive-icon transition hover:text-foreground"
          >
            {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </button>
        </div>

        <ClayButton
          type="submit"
          variant="primary"
          fullWidth
          size="lg"
          loading={submitting}
          disabled={submitting}
        >
          Sign in
        </ClayButton>
      </form>

      <div className="flex items-center gap-3 text-xs text-foreground/50">
        <span className="h-px flex-1 bg-foreground/10" />
        <span>or</span>
        <span className="h-px flex-1 bg-foreground/10" />
      </div>

      <ClayButton
        type="button"
        variant="raised"
        fullWidth
        size="lg"
        loading={googleLoading}
        disabled={!online || googleLoading}
        onClick={onGoogle}
      >
        <GoogleIcon className="h-5 w-5" />
        Continue with Google
      </ClayButton>

      <p className="text-center text-sm text-foreground/60">
        New here?{" "}
        <Link
          href="/register"
          className="font-semibold text-brand underline-offset-4 transition hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
