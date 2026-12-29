"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowLeftIcon, PlusIcon } from "@/components/icons";
import { ClayButton, ClayAvatar } from "@/components/clay";
import { useAuth } from "@/lib/auth-context";

export function PageHeader({
  title,
  subtitle,
  back,
  leading,
  actions,
  desktopActions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: boolean | string;
  /** Optional slot rendered to the left of the title (e.g. a profile button). */
  leading?: ReactNode;
  /** Mobile actions slot. */
  actions?: ReactNode;
  /** Desktop top-bar actions (Add expense button, theme toggle, greeting). */
  desktopActions?: ReactNode;
}) {
  const router = useRouter();
  const { profile } = useAuth();
  const showBack = Boolean(back);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const firstName = (profile?.name ?? "there").split(" ")[0];

  return (
    <header
      className={cn(
        "sticky top-0 z-30 transition-colors duration-200",
        scrolled
          ? "border-0 border-0 bg-background/85 backdrop-blur-md"
          : "border-0 border-0 bg-transparent"
      )}
    >
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3">
        {leading}
        {showBack &&
          (typeof back === "string" ? (
            <Link
              href={back}
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 transition hover:bg-surface-muted"
              aria-label="Back"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 transition hover:bg-surface-muted"
              aria-label="Back"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </button>
          ))}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold leading-tight">{title}</h1>
          {subtitle && (
            <p className="truncate text-xs text-foreground/55">{subtitle}</p>
          )}
        </div>
        {desktopActions ? (
          /* Desktop top bar: greeting, theme toggle, Add expense button */
          <div className="flex items-center gap-3 ml-4">
            <div className="hidden md:flex items-center gap-2 text-[var(--font-nunito)]">
              <p className="text-sm font-semibold text-foreground">
                Hi, {firstName}
              </p>
            </div>
            {desktopActions}
          </div>
        ) : (
          <div className="ml-2">{actions}</div>
        )}
      </div>
    </header>
  );
}

export function DesktopTopBar({
  title,
  subtitle,
  back,
  leading,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: boolean | string;
  leading?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const { profile } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const firstName = (profile?.name ?? "there").split(" ")[0];

  return (
    <header
      className={cn(
        "sticky top-0 z-30 transition-colors duration-200",
        scrolled
          ? "border-0 border-0 bg-background/85 backdrop-blur-md"
          : "border-0 border-0 bg-transparent"
      )}
    >
      <div className="flex max-w-[1200px] items-center gap-4 px-6 py-3 mx-auto">
        {leading}
        {showBackEl(back, router)}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold leading-tight">{title}</h1>
          {subtitle && (
            <p className="truncate text-xs text-foreground/55">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-3 ml-auto">
          <div className="hidden md:flex items-center gap-2 text-[var(--font-nunito)]">
            <p className="text-sm font-semibold text-foreground">
              Hi, {firstName}
            </p>
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}

function showBackEl(
  back: boolean | string | undefined,
  router: ReturnType<typeof useRouter>
) {
  if (!back) return null;
  if (typeof back === "string") {
    return (
      <Link
        href={back}
        className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 transition hover:bg-surface-muted"
        aria-label="Back"
      >
        <ArrowLeftIcon className="h-5 w-5" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 transition hover:bg-surface-muted"
      aria-label="Back"
    >
      <ArrowLeftIcon className="h-5 w-5" />
    </button>
  );
}

