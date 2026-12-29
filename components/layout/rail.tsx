"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import {
  HomeIcon,
  ReceiptIcon,
  SettingsIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/icons";

const RAIL_NAV = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/expenses", label: "Expenses", Icon: ReceiptIcon },
  { href: "/accounts", label: "Accounts", Icon: WalletIcon },
  { href: "/people", label: "People", Icon: UsersIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

export function LeftRail() {
  const pathname = usePathname();

  const isDetail = pathname.includes("/detail") || pathname.includes("/edit");

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 bottom-0 z-30 w-[88px] flex flex-col items-center py-4 gap-2 border-0 bg-surface/95 shadow-clay backdrop-blur-md transition-opacity duration-300",
        isDetail ? "opacity-0 pointer-events-none" : "opacity-100"
      )}
    >
      {RAIL_NAV.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            prefetch
            className={cn(
              "flex flex-col items-center justify-center rounded-[20px] p-2.5 text-[10px] font-semibold transition-all duration-200",
              active
                ? "bg-[var(--brand-gradient)] text-brand-foreground shadow-clay-primary"
                : "text-inactive-icon hover:bg-surface/50 hover:text-foreground"
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className={cn("h-5 w-5", active && "drop-shadow-clay")} />
            <span className="mt-0.5">{label}</span>
          </Link>
        );
      })}
    </aside>
  );
}
