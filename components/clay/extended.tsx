"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, FormField, Input, Sheet, Textarea } from "./ui-primitives";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";

export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = "Delete", loading = false }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; children: ReactNode; confirmLabel?: string; loading?: boolean;
}) {
  return <Sheet open={open} onClose={onClose} title={title} footer={<div className="clay-confirm-actions"><Button variant="secondary" fullWidth onClick={onClose}>Cancel</Button><Button variant="danger" fullWidth loading={loading} onClick={onConfirm}>{confirmLabel}</Button></div>}><div className="clay-confirm-content"><span className="clay-confirm-icon" aria-hidden="true">!</span><div>{children}</div></div></Sheet>;
}

export function AmountField({ label, value, onChange, error, placeholder = "0", ...props }: {
  label: string; value: string; onChange: (value: string) => void; error?: string; placeholder?: string; inputMode?: "decimal" | "numeric";
}) {
  return <FormField label={label} error={error}><div className="clay-amount-field"><span>Rs</span><Input type="number" inputMode={props.inputMode ?? "decimal"} min={0} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></div></FormField>;
}

export function DatePicker({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = value ? new Date(`${value}T12:00:00`) : new Date();
  const [month, setMonth] = useState(new Date(current.getFullYear(), current.getMonth(), 1));
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [month]);
  const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  const chooseOffset = (offset: number) => { const date = new Date(); date.setDate(date.getDate()+offset); onChange(iso(date)); setMonth(new Date(date.getFullYear(),date.getMonth(),1)); setOpen(false); };
  // Close calendar when clicking outside the date picker component.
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
  return <div ref={rootRef} className="clay-date-root"><FormField label={label}><button type="button" className="clay-date-trigger" aria-expanded={open} onClick={() => setOpen((current)=>!current)}>{value ? formatDate(value) : "Choose date"}</button></FormField>{open&&<><button type="button" aria-label="Close calendar" className="clay-calendar-backdrop" onClick={()=>setOpen(false)}/><div className="clay-calendar-popover"><div className="clay-calendar-header"><Button variant="secondary" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}>‹</Button><strong>{month.toLocaleDateString(undefined,{month:"long",year:"numeric"})}</strong><Button variant="secondary" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}>›</Button></div><div className="clay-calendar-grid">{["S","M","T","W","T","F","S"].map((day,index)=><span key={`${day}-${index}`}>{day}</span>)} {days.map((day,index)=>day===null?<i key={`blank-${index}`} />:<button key={day} type="button" aria-pressed={value===iso(new Date(month.getFullYear(),month.getMonth(),day))} onClick={()=>{onChange(iso(new Date(month.getFullYear(),month.getMonth(),day)));setOpen(false);}}>{day}</button>)}</div><div className="clay-date-quick"><Button variant="secondary" onClick={() => chooseOffset(0)}>Today</Button><Button variant="secondary" onClick={() => chooseOffset(-1)}>Yesterday</Button></div></div></>}</div>;
}

export function ClayCheckbox({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("clay-checkbox", checked && "is-checked")}><span>{checked ? "✓" : ""}</span></button>;
}

export function ClayRadio({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <button type="button" role="radio" aria-checked={checked} aria-label={label} onClick={onChange} className={cn("clay-radio", checked && "is-checked")}><span /></button>;
}

export function SwitchControl({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("clay-switch", checked && "is-checked")}><span /></button>;
}

export function ClayBanner({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "warning" | "error" }) {
  return <div role="status" className={cn("clay-banner", `clay-banner-${tone}`)}><span className="clay-banner-icon" aria-hidden="true">{tone === "success" ? "✓" : tone === "error" ? "!" : "i"}</span><div>{children}</div></div>;
}

export function Menu({ trigger, children, label = "Open menu" }: { trigger: ReactNode; children: ReactNode; label?: string }) {
  const [open,setOpen]=useState(false);
  return <div className="clay-menu-root"><button type="button" aria-label={label} aria-expanded={open} aria-haspopup="menu" onClick={()=>setOpen((value)=>!value)}>{trigger}</button>{open&&<><button type="button" className="clay-menu-backdrop" aria-label="Close menu" onClick={()=>setOpen(false)}/><div role="menu" className="clay-menu-popover" onClick={()=>setOpen(false)}>{children}</div></>}</div>;
}

export { Textarea as ClayTextarea };
