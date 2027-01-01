"use client";

import {
  Children,
  forwardRef,
  useEffect,
  useRef,
  useState,
  useId,
  type ReactElement,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import { formatMoney, formatSignedMoney, initials } from "@/lib/format";
import { createPortal } from "react-dom";

/* ------------------------------------------------------------------ Button */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "soft";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "clay-button-primary",
  secondary: "clay-button-secondary",
  ghost: "clay-button-ghost",
  danger: "clay-button-danger",
  soft: "clay-button-soft",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-11 px-3 text-sm rounded-[18px] gap-1.5",
  md: "min-h-11 px-4 text-sm rounded-[20px] gap-2",
  lg: "min-h-[54px] px-5 text-base rounded-[22px] gap-2",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, fullWidth, className, children, disabled, ...rest },
  ref
) {
  let variantStyle = BUTTON_VARIANTS[variant];
  if (className && /\bbg-/.test(className)) {
    variantStyle = variantStyle.replace(/\bbg-\S+\b/g, "");
  }
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "clay-button inline-flex items-center justify-center font-semibold transition-transform duration-120 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-55",
        variantStyle,
        BUTTON_SIZES[size],
        fullWidth && "w-full",
        className
      )}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
});

export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
>(function IconButton({ className, label, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      aria-label={label}
      className={cn(
        "clay-icon-button inline-flex h-12 w-12 items-center justify-center rounded-[18px] text-foreground transition-transform duration-120 active:scale-[.97] focus-visible:outline-3 focus-visible:outline-brand focus-visible:outline-offset-3",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

/* -------------------------------------------------------------------- Card */

export function Card({
  className,
  children,
  as: As = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section" | "li";
}) {
  return (
    <As
      className={cn(
        "clay-card rounded-[28px] bg-surface p-5 shadow-clay",
        className
      )}
    >
      {children}
    </As>
  );
}

export function SectionTitle({
  title,
  action,
  className,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("clay-section-label mb-3 flex items-center justify-between", className)}>
      <h2>
        {title}
      </h2>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------- Fields */

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-foreground/70">
      {children}
    </label>
  );
}

const FIELD_BASE =
  "clay-field w-full rounded-[20px] bg-surface-muted px-[18px] text-[15px] text-foreground placeholder:text-inactive-icon focus-visible:outline-3 focus-visible:outline-brand focus-visible:outline-offset-3 disabled:opacity-60";

const AUTH_FIELD_BASE =
  "clay-field w-full rounded-[20px] bg-surface-muted px-[18px] text-[15px] text-foreground placeholder:text-inactive-icon focus-visible:outline-3 focus-visible:outline-brand focus-visible:outline-offset-3 disabled:opacity-60";

function resolveFieldClasses(base: string, className?: string): string {
  if (!className) return base;
  let classes = base;
  if (/\bbg-/.test(className)) {
    classes = classes.replace(/\bbg-surface\b/, "");
  }
  if (/\bplaceholder:/.test(className)) {
    classes = classes.replace(/\bplaceholder:text-foreground\/\d+\b/, "");
  }
  if (/\btext-(white|black|slate-|gray-|zinc-|neutral-|stone-|rose-|indigo-)/.test(className)) {
    classes = classes.replace(/\btext-foreground\b/, "");
  }
  if (/\bborder-(white|black|slate-|gray-|zinc-|neutral-|stone-|rose-|indigo-)/.test(className)) {
    classes = classes.replace(/\bborder-border\b/, "");
  }
  return cn(classes, className);
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  variant?: "default" | "auth";
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, variant = "default", ...rest }, ref) {
    const base = variant === "auth" ? AUTH_FIELD_BASE : FIELD_BASE;
    return <input ref={ref} className={resolveFieldClasses(base, className)} {...rest} />;
  }
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={resolveFieldClasses(cn(FIELD_BASE, "min-h-[80px] resize-none"), className)}
      {...rest}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, value, defaultValue, onChange, onBlur, disabled, name, id, ...rest }, ref) {
    const generatedId = useId();
    const triggerId = id ?? generatedId;
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(String(defaultValue ?? ""));
    const rootRef = useRef<HTMLDivElement>(null);
    const options = Children.toArray(children).filter((child) => typeof child === "object" && child !== null && "props" in child) as ReactElement<{ value?: string; children?: ReactNode; disabled?: boolean }>[];
    const selected = String(value ?? localValue ?? "");
    const selectedOption = options.find((option) => String(option.props.value ?? option.props.children) === selected);
    const hiddenSelectRef = (element: HTMLSelectElement | null) => {
      if (typeof ref === "function") ref(element);
      else if (ref) ref.current = element;
    };
    const selectOption = (nextValue: string) => {
      if (value === undefined) setLocalValue(nextValue);
      onChange?.({ target: { value: nextValue, name }, currentTarget: { value: nextValue, name } } as unknown as React.ChangeEvent<HTMLSelectElement>);
      setOpen(false);
    };
    // Close dropdown when clicking outside the select component.
    useEffect(() => {
      if (!open) return;
      const onDocumentClick = (e: MouseEvent) => {
        if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
          setOpen(false);
        }
      };
      document.addEventListener("mousedown", onDocumentClick);
      return () => document.removeEventListener("mousedown", onDocumentClick);
    }, [open]);
    return (
      <div ref={rootRef} className={cn("clay-select-root", className)}>
        <select ref={hiddenSelectRef} id={triggerId} name={name} value={value} defaultValue={defaultValue} onChange={onChange} tabIndex={-1} aria-hidden="true" className="clay-select-native" {...rest}>{children}</select>
        <button type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${triggerId}-options`} onClick={() => setOpen((current) => !current)} onBlur={onBlur as unknown as React.FocusEventHandler<HTMLButtonElement>} className="clay-select-trigger">
          <span>{selectedOption?.props.children ?? "Select…"}</span><span aria-hidden="true" className="clay-select-chevron">⌄</span>
        </button>
        {open && <><button type="button" aria-label="Close options" className="clay-select-backdrop" onClick={() => setOpen(false)} /><div id={`${triggerId}-options`} role="listbox" className="clay-select-options">{options.map((option, index) => { const optionValue = String(option.props.value ?? option.props.children ?? ""); return <button key={`${optionValue}-${index}`} type="button" role="option" aria-selected={optionValue === selected} disabled={option.props.disabled} className={optionValue === selected ? "is-selected" : ""} onClick={() => selectOption(optionValue)}>{option.props.children}</button>; })}</div></>}
      </div>
    );
  }
);

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-negative">{message}</p>;
}

export function FormField({
  label,
  error,
  hint,
  children,
}: {
  label?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      {label && <Label>{label}</Label>}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-foreground/45">{hint}</p>}
      <FieldError message={error} />
    </div>
  );
}

/* ------------------------------------------------------------ Segmented etc */

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ value: T; label: string; icon?: ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("clay-segment-track flex rounded-[24px] p-1.5", className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "clay-segment-option flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[18px] px-3 py-2 text-sm font-semibold transition-transform active:scale-[.97]",
            value === opt.value
              ? "is-active"
              : ""
          )}
        >
          {opt.icon}
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({
  active,
  children,
  onClick,
  className,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "clay-chip inline-flex shrink-0 items-center gap-1.5 rounded-[20px] px-3 py-1.5 text-sm font-semibold transition-transform active:scale-[.97]",
        active
          ? "is-active"
          : "",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "positive" | "negative" | "brand" | "warning";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-surface-muted text-foreground/60",
    positive: "bg-positive/12 text-positive",
    negative: "bg-negative/12 text-negative",
    brand: "bg-brand/12 text-brand",
    warning: "bg-amber-500/15 text-amber-600",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Avatar({
  name,
  size = 40,
  color,
  src,
  className,
}: {
  name: string;
  size?: number;
  color?: string;
  /** Optional avatar image (URL or data URL). Falls back to initials. */
  src?: string | null;
  className?: string;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full object-cover", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={cn(
        "clay-avatar-face inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        className
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: color ?? "var(--clay-avatar-gradient)",
      }}
    >
      {initials(name)}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("animate-spin", className)} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="clay-empty-state">
      {icon && <div className="clay-empty-icon">{icon}</div>}
      <p className="clay-empty-title">{title}</p>
      {description && (
        <p className="clay-empty-description">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function MoneyText({
  amount,
  signed,
  currency = "PKR",
  className,
}: {
  amount: number;
  signed?: boolean;
  currency?: string;
  className?: string;
}) {
  const tone = signed && amount !== 0 ? (amount > 0 ? "text-positive" : "text-negative") : "";
  return (
    <span className={cn("tabular-nums", tone, className)}>
      {signed ? formatSignedMoney(amount, currency) : formatMoney(amount, currency)}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-surface-muted", className)}>
      <div
        className="clay-progress-fill"
        style={{ transform: `scaleX(${Math.min(100, Math.max(0, value)) / 100})` }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------- Sheet */

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const swipeStartRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const oldOverflow = document.body.style.overflow;
    const appMain = document.querySelector("main");
    const wasInert = appMain?.inert ?? false;
    if (appMain) appMain.inert = true;
    document.body.style.overflow = "hidden";
    history.pushState({ ...(history.state ?? {}), clayOverlay: true }, "", location.href);
    const focusable = () => panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])') ?? [];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); closeFromUi(); return; }
      if (e.key !== "Tab") return;
      const items = [...focusable()];
      if (!items.length) { e.preventDefault(); panelRef.current?.focus(); return; }
      const first = items[0]; const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    function closeFromUi() {
      if (history.state?.clayOverlay) history.back();
      else onCloseRef.current();
    }
    const onPop = () => onCloseRef.current();
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    requestAnimationFrame(() => focusable()[0]?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
      document.body.style.overflow = oldOverflow;
      if (appMain) appMain.inert = wasInert;
      if (history.state?.clayOverlay) history.back();
      openerRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal((
    <div className="clay-overlay-root fixed inset-0 z-[50] flex items-end justify-center sm:items-center">
      <div
        className="clay-overlay-backdrop absolute inset-0"
        onClick={() => { if (history.state?.clayOverlay) history.back(); else onClose(); }}
      />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="clay-sheet-panel relative z-10 flex max-h-[88vh] w-full flex-col animate-slide-up sm:max-w-[480px]">
        <div className="clay-sheet-handle" onPointerDown={(event) => { swipeStartRef.current = event.clientY; }} onPointerUp={(event) => { if (swipeStartRef.current !== null && event.clientY - swipeStartRef.current > 80) { if (history.state?.clayOverlay) history.back(); else onClose(); } swipeStartRef.current = null; }} />
        <div className="clay-sheet-header flex items-center justify-between">
          <h3>{title}</h3>
          <IconButton label="Close" onClick={() => { if (history.state?.clayOverlay) history.back(); else onClose(); }}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </IconButton>
        </div>
        <div className="clay-sheet-body overflow-y-auto">{children}</div>
        {footer && <div className="clay-sheet-footer safe-bottom">{footer}</div>}
      </div>
    </div>
  ), document.body);
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  className,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-3 text-left transition",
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
