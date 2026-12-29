"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const EASE_CLAY = [0.22, 1, 0.36, 1] as const;

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/* Keyed by pathname so route changes animate quickly without blocking navigation
   or waiting for an exit phase (mode="wait"). */
export function PageTransition({ children, className }: PageTransitionProps) {
  const pathname = usePathname();
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: EASE_CLAY }}
      className={cn("min-h-0", className)}
    >
      {children}
    </motion.div>
  );
}
