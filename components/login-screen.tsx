"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ClayButton,
  ClayCard,
  ClayInput,
} from "@/components/clay";
import { GoogleIcon, EyeIcon, EyeOffIcon, ArrowLeftIcon } from "@/components/icons";
import { friendlyError, useAuth } from "@/lib/auth-context";
import { loginSchema, type LoginValues } from "@/lib/validation";
import { registerSchema, type RegisterValues } from "@/lib/validation";
import { useToast } from "@/components/toast";
import { useOnline } from "@/lib/online";

/* ------------------------------------------------------------------ Install banner */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function InstallBanner({ onClose }: { onClose: () => void }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const key = "expenza_install_banner_dismissed";
    const dismissedAt = Number(localStorage.getItem(key) || 0);
    if (dismissedAt && Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) {
      setDismissed(true);
      return;
    }
    if (dismissedAt) localStorage.removeItem(key);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setDismissed(true);
      try { localStorage.setItem(key, String(Date.now())); } catch {}
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || !deferred) return null;

  const handleInstall = async () => {
    if (!deferred) return;
    try {
      await deferred.prompt();
      await deferred.userChoice;
      setDismissed(true);
      try { localStorage.setItem("expenza_install_banner_dismissed", String(Date.now())); } catch {}
    } catch {
      // Ignore install failures
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10, transition: { duration: 0.2 } }}
      className="login-install-banner"
    >
      <button
        type="button"
        onClick={handleInstall}
        className="flex flex-1 items-center gap-3 text-left"
      >
        <span className="login-install-icon">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 16V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
            <polyline points="14 2 6 12 14 22" />
          </svg>
        </span>
        <span className="login-install-copy">
          <span className="login-install-title block">Install Expenza</span>
          <span className="login-install-subtitle block">Add it to your home screen</span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try { localStorage.setItem("expenza_install_banner_dismissed", String(Date.now())); } catch {}
          onClose();
        }}
        className="login-install-close"
        aria-label="Dismiss"
      >
        ×
      </button>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ Error strip with shake */

interface ErrorStripProps {
  message: string;
  onDismiss: () => void;
}

function ErrorStrip({ message, onDismiss }: ErrorStripProps) {
  const [shakeCount, setShakeCount] = useState(0);

  const triggerShake = useCallback(() => setShakeCount((count) => count + 1), []);

  useEffect(() => {
    triggerShake();
  }, [message, triggerShake]);

  return (
    <motion.div
      layoutId="error-strip"
      initial={{ opacity: 0, y: -10 }}
      animate={{
        opacity: 1,
        y: 0,
        x: shakeCount > 0 ? [0, -6, 6, -6, 6, 0] : 0,
      }}
      exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
      transition={{ duration: 0.24, ease: "easeInOut" }}
      className="mb-3 flex items-center gap-2 rounded-[20px] bg-negative/10 shadow-clay-inset px-3.5 py-2.5 text-negative"
    >
      <div className="flex flex-1 items-start gap-2">
        <svg className="h-4 w-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M12 9v2m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" strokeWidth="2" />
        </svg>
        <p className="text-xs font-medium">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="ml-auto text-inactive-icon hover:text-negative transition"
      >
        ×
      </button>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ Brand mark (shared layoutId with splash) */

function LoginBrandMark() {
  return (
    <div className="relative flex items-center justify-center">
      <motion.div
        layoutId="brand-logo"
        className="relative flex h-[84px] w-[84px] items-center justify-center lg:h-[100px] lg:w-[100px]"
        style={{
          borderRadius: "50%",
          background: "var(--clay-surface)",
          boxShadow: "var(--shadow-login-mark)",
        }}
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] as const }}
      >
        <svg viewBox="0 0 512 512" className="h-[62%] w-[62%]" aria-hidden="true">
          <defs>
            <linearGradient id="loginEmblemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--clay-primary-hi)" />
              <stop offset="100%" stopColor="var(--clay-primary)" />
            </linearGradient>
          </defs>
          <g>
            <path d="M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z" fill="url(#loginEmblemGrad)" transform="rotate(0 256 256)" />
            <path d="M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z" fill="url(#loginEmblemGrad)" transform="rotate(60 256 256)" />
            <path d="M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z" fill="url(#loginEmblemGrad)" transform="rotate(120 256 256)" />
            <path d="M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z" fill="url(#loginEmblemGrad)" transform="rotate(180 256 256)" />
            <path d="M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z" fill="url(#loginEmblemGrad)" transform="rotate(240 256 256)" />
            <path d="M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z" fill="url(#loginEmblemGrad)" transform="rotate(300 256 256)" />
          </g>
        </svg>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ Wordmark (shared layoutId with splash) */

function LoginWordmark() {
  return (
    <motion.h1
      layoutId="brand-word"
      className="login-wordmark text-center"
      style={{
        fontFamily: 'var(--font-fredoka), system-ui, sans-serif',
        fontSize: "30px",
        fontWeight: 600,
        letterSpacing: "4px",
        textTransform: "uppercase",
        color: "var(--clay-primary)",
        paddingLeft: "0",
      }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] as const }}
    >
      <span className="inline-block" style={{ transform: "skewX(-10deg)" }}>
        EXPENZA
      </span>
    </motion.h1>
  );
}

/* ------------------------------------------------------------------ LoginScreen */

interface LoginScreenProps {
  onSignInComplete?: () => void;
}

export function LoginScreen({ onSignInComplete }: LoginScreenProps) {
  const { signIn, signInWithGoogle, signUp } = useAuth();
  const { toast } = useToast();
  const online = useOnline();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [installBannerOpen, setInstallBannerOpen] = useState(true);

  /* --- Sign-in form --- */
  const {
    register: registerSignin,
    handleSubmit: handleSubmitSignin,
    formState: { errors: signinErrors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSigninSubmit = async (values: LoginValues) => {
    setServerError("");
    setSubmitting(true);
    try {
      await signIn(values.email, values.password);
      toast("Welcome back!", "success");
      onSignInComplete?.();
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
        "Continue with Google requires an internet connection. Please connect or use email & password.",
        "info"
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      toast("Welcome back!", "success");
      onSignInComplete?.();
    } catch (error: unknown) {
      setServerError(friendlyError(error));
    } finally {
      setGoogleLoading(false);
    }
  };

  /* --- Sign-up form --- */
  const {
    register: registerSignup,
    handleSubmit: handleSubmitSignup,
    formState: { errors: signupErrors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const onSignupSubmit = async (values: RegisterValues) => {
    setServerError("");
    setSubmitting(true);
    try {
      await signUp(values.name, values.email, values.password);
      toast("Account created. Welcome!", "success");
      onSignInComplete?.();
    } catch (error: unknown) {
      setServerError(friendlyError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-screen relative flex min-h-dvh flex-col overflow-x-hidden select-none lg:flex-row">
      {/* Background */}
      <div className="login-background" />
      <div aria-hidden="true" className="login-ball login-ball-peach" />
      <div aria-hidden="true" className="login-ball login-ball-mint" />

      {/* Desktop: brand panel on the left */}
      <div className="relative z-10 hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-8">
        <div className="flex flex-col items-center justify-center h-full max-h-screen">
          <div className="flex flex-col items-center space-y-8">
            <LoginBrandMark />
            <LoginWordmark />
            <p className="login-tagline">
              Track · Manage · Grow
            </p>
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="login-content relative z-10 mx-auto flex w-full flex-col items-center px-6 lg:w-1/2 lg:max-w-none lg:items-center lg:justify-center lg:px-8 lg:py-8">
        {/* Mobile: brand mark under the header area */}
        <div className="login-mobile-brand lg:hidden">
          <LoginBrandMark />
          <LoginWordmark />
          <p className="login-tagline">TRACK · MANAGE · GROW</p>
        </div>

        {/* Error strip */}
        {serverError && (
          <ErrorStrip message={serverError} onDismiss={() => setServerError("")} />
        )}

        {/* Form card */}
        <AnimatePresence mode="wait">
          {mode === "signin" ? (
            <ClayCard
              key="signin-card"
              raised
              className="login-form-card w-full max-w-xl space-y-5"
            >
              <div className="space-y-2">
                <h2 className="login-card-title">
                  Welcome back
                </h2>
              </div>

              <form onSubmit={handleSubmitSignin(onSigninSubmit)} className="space-y-4" noValidate>
                <ClayInput
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  error={signinErrors.email?.message}
                  {...registerSignin("email")}
                  disabled={submitting}
                  className="login-input"
                />

                <div className="relative">
                  <ClayInput
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    error={signinErrors.password?.message}
                    {...registerSignin("password")}
                    disabled={submitting}
                    className="login-input login-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="login-password-toggle"
                  >
                    {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                  </button>
                </div>

                <ClayButton
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  className="login-signin-button"
                  loading={submitting}
                  disabled={submitting}
                >
                  Sign in
                </ClayButton>
              </form>

              <div className="login-divider">
                <span className="login-divider-line" />
                <span className="login-divider-word">or</span>
                <span className="login-divider-line" />
              </div>

              <ClayButton
                type="button"
                variant="raised"
                fullWidth
                size="lg"
                className="login-google-button"
                loading={googleLoading}
                disabled={!online || googleLoading}
                onClick={onGoogle}
              >
                <GoogleIcon className="h-5 w-5 shrink-0" />
                Continue with Google
              </ClayButton>

              <p className="login-footer">
                New here?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className="login-create-link"
                >
                  Create an account
                </button>
              </p>
            </ClayCard>
          ) : (
            <ClayCard
              key="signup-card"
              raised
              className="login-form-card w-full max-w-xl space-y-5"
            >
              <div className="space-y-2">
                <h2 className="text-[var(--font-fredoka)] text-lg font-semibold text-foreground tracking-tight">
                  Create account
                </h2>
                <p className="text-sm text-muted">Join Expenza and start tracking your money</p>
              </div>

              <form onSubmit={handleSubmitSignup(onSignupSubmit)} className="space-y-4" noValidate>
                <ClayInput
                  label="Full name"
                  autoComplete="name"
                  placeholder="Ahmed Khan"
                  error={signupErrors.name?.message}
                  {...registerSignup("name")}
                  disabled={submitting}
                />

                <ClayInput
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  error={signupErrors.email?.message}
                  {...registerSignup("email")}
                  disabled={submitting}
                />

                <div className="relative">
                  <ClayInput
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    error={signupErrors.password?.message}
                    {...registerSignup("password")}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-[38px] text-inactive-icon hover:text-foreground transition"
                  >
                    {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                  </button>
                </div>

                <ClayInput
                  label="Confirm password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  error={signupErrors.confirmPassword?.message}
                  {...registerSignup("confirmPassword")}
                  disabled={submitting}
                />

                <ClayButton
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  loading={submitting}
                  disabled={submitting}
                >
                  Create account
                </ClayButton>
              </form>

              <div className="flex items-center gap-3 text-[10px] text-muted">
                <span className="h-px flex-1 bg-border-0" />
                <span>or</span>
                <span className="h-px flex-1 bg-border-0" />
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
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signin")}
                  className="font-semibold text-brand underline-offset-4 hover:underline transition"
                >
                  Sign in
                </button>
              </p>
            </ClayCard>
          )}
        </AnimatePresence>

        {/* Install banner */}
        <AnimatePresence>
          {installBannerOpen && (
            <InstallBanner key="install-banner" onClose={() => setInstallBannerOpen(false)} />
          )}
        </AnimatePresence>
      </div>

      {/* Mobile back button for sign-up flow */}
      {mode === "signup" && (
        <button
          type="button"
          onClick={() => setMode("signin")}
          className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-foreground/60 hover:bg-surface-muted transition lg:hidden"
          aria-label="Back to sign in"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export default LoginScreen;

