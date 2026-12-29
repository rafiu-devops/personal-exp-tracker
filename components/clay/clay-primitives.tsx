"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/cn";
import { formatMoney, formatSignedMoney, initials } from "@/lib/format";
import { formatMoney as _fmt } from "@/lib/format";
import Link from "next/link";
import { PlusIcon } from "@/components/icons";

/* ------------------------------------------------------------------ ClayCard */

interface ClayCardProps {
  className?: string;
  children: ReactNode;
  raised?: boolean;
  pressed?: boolean;
  as?: "div" | "section" | "li" | "button";
}

export function ClayCard({
  className,
  children,
  raised = true,
  pressed = false,
  as: As = "div",
}: ClayCardProps) {
  return (
    <As
      className={cn(
        "rounded-[28px] border border-border bg-surface transition-colors",
        raised && !pressed && "shadow-clay",
        pressed && "shadow-clay-inset",
        className
      )}
    >
      {children}
    </As>
  );
}

export function SectionLabel({ children, title, action, className }: { children?: ReactNode; title?: string; action?: ReactNode; className?: string }) {
  return <div className={cn("clay-section-label", className)}><h2>{children ?? title}</h2>{action}</div>;
}

export function Fab({
  href = "/expenses/new",
  label = "Add expense",
  className,
  onClick,
}: {
  href?: string;
  label?: string;
  className?: string;
  onClick?: () => void;
}) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={cn("dashboard-fab transition-transform active:scale-[.97]", className)}
      >
        <PlusIcon className="h-7 w-7" />
      </button>
    );
  }
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn("dashboard-fab transition-transform active:scale-[.97]", className)}
    >
      <PlusIcon className="h-7 w-7" />
    </Link>
  );
}

/* Hero card (30px radius, used for balance hero) */
export function ClayHeroCard({
  className,
  children,
  primary = false,
}: {
  className?: string;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[30px] border border-border bg-surface transition-colors",
        primary
          ? "bg-[var(--brand-gradient)] text-brand-foreground shadow-clay-primary"
          : "shadow-clay",
        className
      )}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ ClayButton */

type ClayButtonVariant = "primary" | "raised" | "danger" | "ghost";
type ClayButtonSize = "sm" | "md" | "lg";

const CLAY_BUTTON_VARIANTS: Record<ClayButtonVariant, string> = {
  primary:
    "text-white shadow-clay-primary",
  raised: "bg-surface text-foreground shadow-clay",
  danger: "bg-negative text-white shadow-clay",
  ghost: "text-foreground/70 hover:bg-surface-muted",
};

const CLAY_BUTTON_SIZES: Record<ClayButtonSize, string> = {
  sm: "h-9 px-3 text-xs rounded-2xl",
  md: "h-11 px-4 text-sm rounded-2xl",
  lg: "h-12 px-5 text-base rounded-2xl",
};

interface ClayButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ClayButtonVariant;
  size?: ClayButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  pressed?: boolean;
}

export function ClayButton({
  variant = "primary",
  size = "md",
  loading,
  fullWidth,
  className,
  children,
  disabled,
  pressed = false,
  style: customStyle,
  ...rest
}: ClayButtonProps) {
  let variantStyle = CLAY_BUTTON_VARIANTS[variant];
  if (className && /\bbg-/.test(className)) {
    variantStyle = variantStyle.replace(/\bbg-\S+\b/g, "");
  }

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition-transform duration-120 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed",
        pressed && "scale-95",
        variantStyle,
        CLAY_BUTTON_SIZES[size],
        fullWidth && "w-full",
        className
      )}
      style={variant === "primary" ? {
        background: "linear-gradient(145deg, #7F77FF, #5B52F0)",
        boxShadow: "9px 11px 22px rgba(91,82,240,.4), -6px -6px 14px #fff, inset -5px -6px 10px rgba(40,30,160,.35), inset 5px 5px 10px rgba(255,255,255,.35)",
        border: "none",
        ...customStyle,
      } : customStyle}
      {...rest}
    >
      {loading && (
        <svg
          className="animate-spin h-4 w-4 mr-2"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-90"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ ClayInput */

interface ClayInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  prefix?: string;
  showToggle?: boolean;
  labelClassName?: string;
}

export function ClayInput({
  label,
  error,
  prefix,
  className,
  labelClassName,
  ...rest
}: ClayInputProps) {
  const generatedId = useId();
  const inputId = rest.id ?? generatedId;
  return (
    <div className="login-input-wrap">
      {label && (
        <label
          htmlFor={inputId}
          className={cn("login-input-label", labelClassName)}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          className={cn(
            "login-input",
            prefix && "pl-10",
            className
          )}
          {...rest}
        />
      </div>
      {error && <p className="mt-1 text-xs font-medium text-negative">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ ClayChip */

interface ClayChipProps {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  color?: string;
}

export function ClayChip({
  active,
  children,
  onClick,
  className,
  color,
}: ClayChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[20px] border px-3 py-1.5 text-xs font-semibold transition-all duration-200",
        active
          ? cn(
              "border-brand bg-brand text-brand-foreground shadow-clay-primary",
              color && `bg-[color:var(--${color})]`
            )
          : "border-border bg-surface text-foreground/70 hover:bg-surface-muted hover:text-foreground",
        className
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ ClaySwitch */

interface ClaySwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  className?: string;
}

export function ClaySwitch({
  checked,
  onChange,
  label,
  className,
}: ClaySwitchProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className={cn(
        "relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 focus:outline-none",
        checked
          ? "bg-brand shadow-clay-primary"
          : "bg-surface-muted border border-border shadow-clay-inset",
        className
      )}
    >
      <motion.div
        className={cn(
          "absolute left-1 top-1 h-5 w-5 rounded-full bg-brand-foreground shadow-clay-primary transition-all duration-200 ease-out",
          checked ? "translate-x-5" : "translate-x-0"
        )}
      />
      {label && (
        <span
          className={cn(
            "ml-3 text-sm font-medium text-foreground",
            checked ? "text-brand" : "text-muted"
          )}
        >
          {label}
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ IconTile */

interface IconTileProps {
  children: ReactNode;
  active?: boolean;
  color?: string;
  className?: string;
  size?: number;
}

export function IconTile({
  children,
  active = false,
  color,
  className,
  size = 44,
}: IconTileProps) {
  return (
    <div
      className={cn("clay-icon-tile flex items-center justify-center rounded-[16px] text-[#2B2A4C]", active && "text-white", className)}
      style={{ width: size, height: size, flex: `0 0 ${size}px`, background: active ? "linear-gradient(145deg,#7F77FF,#5B52F0)" : color ?? "#E4E6FA", boxShadow: active ? undefined : "inset -3px -4px 8px rgba(0,0,0,.1), inset 3px 3px 7px rgba(255,255,255,.6), 4px 5px 10px rgba(91,82,240,.15)" }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ StatusPill */

interface StatusPillProps {
  children: ReactNode;
  tone?: "settled" | "positive" | "negative" | "neutral";
  className?: string;
}

export function StatusPill({
  children,
  tone = "neutral",
  className,
}: StatusPillProps) {
  const tones: Record<string, string> = {
    settled: "bg-accent-mint/15 text-accent-mint border-accent-mint/30",
    positive: "bg-positive/15 text-positive border-positive/30",
    negative: "bg-negative/15 text-negative border-negative/30",
    neutral: "bg-surface-muted text-muted border-border",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ AmountText */

interface AmountTextProps {
  amount: number;
  signed?: boolean;
  currency?: string;
  className?: string;
  hidden?: boolean;
  animate?: boolean;
}

export function AmountText({
  amount,
  signed = false,
  currency = "PKR",
  className,
  hidden = false,
  animate = true,
}: AmountTextProps) {
  const [displayed, setDisplayed] = useState(amount);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (animate && mounted) {
      let frame: number;
      const start = performance.now();
      const from = displayed;
      const duration = 600;
      const ease = (t: number) =>
        t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        setDisplayed(from + (amount - from) * ease(p));
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
      return () => cancelAnimationFrame(frame);
    }
  }, [amount, animate, mounted, displayed]);

  const tone = signed && amount !== 0 ? (amount > 0 ? "text-positive" : "text-negative") : "";
  const value = hidden ? "••••" : formatSignedMoney(displayed, currency);

  return (
    <span
      className={cn("tabular-nums font-semibold", tone, className)}
    >
      {value}
    </span>
  );
}

/* ------------------------------------------------------------------ Skeleton */

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  radius?: string;
}

export function Skeleton({
  className,
  width = "100%",
  height = "1em",
  radius = "4px",
}: SkeletonProps) {
  return (
    <div
      className={cn(
        "clay-shimmer rounded",
        `border-border bg-surface-muted`,
        className
      )}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

/* ------------------------------------------------------------------ EmptyState */

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-border bg-surface/60 p-8 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-muted text-foreground/40">
          {icon}
        </div>
      )}
      <p className="font-semibold text-foreground">{title}</p>
      {description && (
        <p className="mt-1 max-w-xs text-sm text-foreground/50">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ ListRow */

interface ClayListRowProps {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  className?: string;
  pressed?: boolean;
}

export function ClayListRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  className,
  pressed = false,
}: ClayListRowProps) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      type="button"
      className={cn(
        "flex w-full items-center gap-3 px-4 py-3 text-left transition-all duration-200",
        pressed && "shadow-clay-inset bg-surface-muted",
        !pressed && "shadow-clay bg-surface",
        onClick && "hover:bg-surface-muted active:bg-surface-muted",
        className
      )}
    >
      {leading}
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-foreground">{title}</div>
        {subtitle && <div className="truncate text-sm text-foreground/50">{subtitle}</div>}
      </div>
      {trailing}
    </Comp>
  );
}

/* ------------------------------------------------------------------ ClayAvatar */

interface ClayAvatarProps {
  name: string;
  size?: number;
  src?: string | null;
  className?: string;
  border?: boolean;
}

export function ClayAvatar({
  name,
  size = 40,
  src,
  className,
  border = false,
}: ClayAvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          "shrink-0 rounded-full object-cover border border-white/40 shadow-clay",
          border && "ring-2 ring-brand",
          className
        )}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white border border-white/40 shadow-clay",
        border && "ring-2 ring-brand",
        className
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: "linear-gradient(135deg,#7F77FF,#5B52F0)",
      }}
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ ClayBall (splash element) */

interface ClayBallProps {
  color: string;
  size: number;
  x: string;
  y: string;
  delay: number;
  floating: boolean;
}

export function ClayBall({
  color,
  size,
  x,
  y,
  delay = 0,
  floating = true,
}: ClayBallProps) {
  return (
    <motion.div
      className="absolute rounded-full"
      style={{
        width: size,
        height: size,
        left: x,
        top: y,
        background: `radial-gradient(circle at 30% 30%, color-mix(in srgb, ${color}, white 40%), ${color})`,
        boxShadow: `6px 6px 12px rgba(0,0,0,0.15), -6px -6px 12px rgba(255,255,255,0.8)`,
      }}
      initial={{ scale: 0.2, opacity: 0, y: 24 }}
      animate={{
        scale: 1,
        opacity: 1,
        y: 0,
        ...(floating
          ? { y: [0, -6, 0] }
          : {}),
      }}
      transition={{
        delay,
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1] as const,
        ...(floating
          ? {
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut",
              duration: 4,
              delay: 1.4 + delay,
            }
          : {}),
      }}
    />
  );
}

/* ------------------------------------------------------------------ SegmentedControl (clay variant) */

interface ClaySegmentedControlProps<T extends string> {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function ClaySegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: ClaySegmentedControlProps<T>) {
  return (
    <div
      className={cn(
        "inline-flex rounded-[20px] border border-border bg-surface shadow-clay-inset p-1",
        className
      )}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "flex flex-1 items-center justify-center rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200",
            value === opt.value
              ? "bg-brand text-brand-foreground shadow-clay-primary"
              : "text-foreground/55 hover:text-foreground hover:bg-surface/50"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
