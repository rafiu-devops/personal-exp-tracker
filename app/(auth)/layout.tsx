"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ClayCard } from "@/components/clay";
import { Spinner } from "@/components/ui";
import { ExpenzaPinwheelSvg } from "@/components/logo";
import { InstallAppPrompt } from "@/components/pwa/install-app";
import { EXPENZA_BRAND } from "@/lib/theme";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [user, loading, router]);

  return (
    <div
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 py-8 select-none"
      style={{ background: "var(--clay-bg)" }}
    >
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center">
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            className="flex h-20 w-20 items-center justify-center rounded-full shadow-clay"
            style={{ background: "var(--clay-surface)" }}
          >
            <ExpenzaPinwheelSvg size={48} fill="var(--clay-primary)" />
          </div>

          <h1
            className="mt-4 text-3xl font-semibold uppercase tracking-[0.2em] text-brand"
            style={{ fontFamily: "var(--font-fredoka), system-ui, sans-serif" }}
          >
            {EXPENZA_BRAND.wordmark}
          </h1>

          <p className="mt-1 text-xs font-bold uppercase tracking-[0.3em] text-foreground/60">
            {EXPENZA_BRAND.tagline}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner className="h-7 w-7 text-brand" />
          </div>
        ) : (
          <ClayCard raised className="w-full p-6 sm:p-8">
            {children}
          </ClayCard>
        )}
      </div>
      <InstallAppPrompt />
    </div>
  );
}
