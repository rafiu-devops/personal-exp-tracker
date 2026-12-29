"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import {
  HomeIcon,
  ReceiptIcon,
  SettingsIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/icons";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/expenses", label: "Expenses", Icon: ReceiptIcon },
  { href: "/accounts", label: "Accounts", Icon: WalletIcon },
  { href: "/people", label: "People", Icon: UsersIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Hide nav on detail screens (PRD: detail screens hide the nav)
  const isDetail = pathname.includes("/detail") || pathname.includes("/edit");

  return (
    <nav
      className={cn(
        "fixed left-[18px] right-[18px] bottom-[calc(22px+env(safe-area-inset-bottom))] z-30 h-[72px] rounded-[36px] border-0 border-0 bg-surface/95 px-2 shadow-clay backdrop-blur-md transition-opacity duration-300",
        isDetail ? "opacity-0 pointer-events-none" : "opacity-100"
      )}
    >
      <ul className="flex h-full items-center justify-around gap-1">
        {NAV.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex flex-1 justify-center">
              <Link
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-[52px] w-[52px] items-center justify-center rounded-[20px] text-inactive-icon transition-transform duration-120 active:scale-[.97]",
                  active && "text-white"
                )}
              >
                {active && <motion.span layoutId="bottom-nav-active" className="bottom-nav-active absolute inset-0 rounded-[20px]" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <Icon className="relative z-[1] h-6 w-6" />
                <span className="sr-only">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

