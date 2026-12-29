"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Avatar, IconButton } from "@/components/ui";

import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/cn";
import {
  BellIcon,
  ChartIcon,
  HomeIcon,
  LogoutIcon,
  ReceiptIcon,
  SettingsIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/icons";
import { ClayAvatar } from "@/components/clay";
import { ConfirmDialog } from "@/components/clay";

interface SidebarContextValue {
  open: () => void;
  close: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

const DRAWER_MENU = [
  { href: "/dashboard", label: "Dashboard", Icon: HomeIcon },
  { href: "/accounts", label: "Accounts", Icon: WalletIcon },
  { href: "/expenses", label: "Expenses", Icon: ReceiptIcon },
  { href: "/people", label: "People", Icon: UsersIcon },
  { href: "/notifications", label: "Notifications", Icon: BellIcon },
  { href: "/reports", label: "Reports", Icon: ChartIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const value = useMemo<SidebarContextValue>(
    () => ({ open: () => setIsOpen(true), close: () => setIsOpen(false) }),
    []
  );

  return (
    <SidebarContext.Provider value={value}>
      {children}
      <MobileDrawer open={isOpen} onClose={() => setIsOpen(false)} />
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used inside <SidebarProvider>");
  return ctx;
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, signOutUser } = useAuth();
  const pathname = usePathname();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const close = useCallback(() => {
    if (history.state?.clayDrawer) history.back();
    else onCloseRef.current();
  }, []);
  const navigateAndClose = useCallback(() => {
    // Close without calling history.back() so we never race with <Link> navigation.
    onCloseRef.current();
  }, []);

  useEffect(() => {
    if (!open) return;
    const main = document.querySelector("main");
    const wasInert = main?.inert ?? false;
    const oldOverflow = document.body.style.overflow;
    if (main) main.inert = true;
    document.body.style.overflow = "hidden";
    history.pushState({ ...(history.state ?? {}), clayDrawer: true }, "", location.href);
    const onPop = () => onCloseRef.current();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); return; }
      if (event.key !== "Tab") return;
      const items = [...(panelRef.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') ?? [])];
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('button[aria-label="Close menu"]')?.focus());
    return () => { window.removeEventListener("popstate", onPop); document.removeEventListener("keydown", onKey); document.body.style.overflow = oldOverflow; if (main) main.inert = wasInert; };
  }, [open, close]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div
        className="mobile-drawer-backdrop absolute inset-0 animate-fade-in"
        onClick={close}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          "mobile-drawer-panel relative z-10 flex h-full w-[min(324px,86vw)] max-w-[86vw] flex-col transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="mobile-drawer-header relative flex min-h-[132px] items-start justify-between px-4 py-5 text-white overflow-hidden">
          <div className="relative flex items-center gap-3">
            <ClayAvatar
              name={profile?.name ?? "You"}
              src={profile?.photoURL}
              size={48}
            />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold tracking-tight">
                {profile?.name ?? "You"}
              </p>
              <p className="truncate text-xs text-white/70">{profile?.email}</p>
            </div>
          </div>
          <div className="relative flex items-center gap-1">
            <IconButton label="Close menu" onClick={close} className="text-white/90 hover:bg-surface/15">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </IconButton>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-4">
          {DRAWER_MENU.map(({ href, label, Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={navigateAndClose}
                className={cn("drawer-menu-item group relative flex items-center gap-3", active ? "drawer-menu-active" : "drawer-menu-inactive")}
              >
                <div
                  className={cn(
                    "drawer-icon-tile flex h-11 w-11 items-center justify-center rounded-[16px] transition-transform",
                    active
                      ? "drawer-icon-active"
                      : "drawer-icon-inactive"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="flex-1">{label}</span>
                {active && (
                  <span className="drawer-active-dot absolute right-3 h-2 w-2 rounded-full bg-brand" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-0 border-0 px-3 py-3">
          <button
            type="button"
            onClick={() => {
              setConfirmSignOut(true);
            }}
            className="flex w-full items-center gap-3 rounded-[20px] px-3 py-2.5 text-sm font-medium text-negative transition hover:bg-negative/10"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-[24px] bg-negative/10 text-negative">
              <LogoutIcon className="h-5 w-5" />
            </div>
            Sign out
          </button>
        </div>
      </aside>
      <ConfirmDialog open={confirmSignOut} onClose={() => setConfirmSignOut(false)} title="Sign out?" confirmLabel="Sign out" onConfirm={() => { setConfirmSignOut(false); navigateAndClose(); void signOutUser(); }}>
        <p>Are you sure you want to sign out?</p>
      </ConfirmDialog>
    </div>
  );
}

/* ------------------------------------------------------------------ Desktop persistent sidebar (264px) */

const DESKTOP_MENU = [
  { href: "/dashboard", label: "Dashboard", Icon: HomeIcon },
  { href: "/accounts", label: "Accounts", Icon: WalletIcon },
  { href: "/expenses", label: "Expenses", Icon: ReceiptIcon },
  { href: "/people", label: "People", Icon: UsersIcon },
  { href: "/notifications", label: "Notifications", Icon: BellIcon },
  { href: "/reports", label: "Reports", Icon: ChartIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

export function DesktopSidebar() {
  const { profile, signOutUser } = useAuth();
  const pathname = usePathname();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <aside
      className="fixed left-0 top-0 bottom-0 z-30 w-[264px] flex flex-col border-0 border-0 bg-surface shadow-clay"
    >
      {/* User card at top */}
      <div className="flex items-center gap-3 rounded-[28px] border-0 border-0 bg-surface p-4 shadow-clay">
        <ClayAvatar
          name={profile?.name ?? "You"}
          src={profile?.photoURL}
          size={40}
          border-0
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground tracking-tight">
            {profile?.name ?? "You"}
          </p>
          <p className="truncate text-[10px] text-muted">{profile?.email}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {DESKTOP_MENU.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex items-center gap-3 rounded-[24px] px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "bg-surface shadow-clay text-brand border-0 border-0"
                  : "text-foreground/60 hover:text-foreground hover:bg-surface/50"
              )}
              aria-current={active ? "page" : undefined}
            >
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-[24px] transition-all duration-200",
                  active
                    ? "bg-brand text-brand-foreground shadow-clay-primary"
                    : "text-inactive-icon"
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="flex-1">{label}</span>
              {active && (
                <span className="h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_0_4px_rgba(91,82,240,0.12)]" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-0 border-0 p-3">
        <button
          type="button"
          onClick={() => setConfirmSignOut(true)}
          className="flex w-full items-center gap-3 rounded-[24px] px-3 py-2.5 text-sm font-medium text-negative transition hover:bg-negative/10 hover:text-negative"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[24px] bg-negative/10 text-negative">
            <LogoutIcon className="h-5 w-5" />
          </div>
          Sign out
        </button>
      </div>
      <ConfirmDialog open={confirmSignOut} onClose={() => setConfirmSignOut(false)} title="Sign out?" confirmLabel="Sign out" onConfirm={() => { setConfirmSignOut(false); void signOutUser(); }}>
        <p>Are you sure you want to sign out?</p>
      </ConfirmDialog>
    </aside>
  );
}

