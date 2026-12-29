"use client";

import { useMemo } from "react";
import { formatMoney, formatMonthLabel } from "@/lib/format";

export interface ChartDatum { name: string; value: number; color: string; }

export function DonutChart({ data }: { data: ChartDatum[] }) {
  const total = data.reduce((sum, entry) => sum + entry.value, 0);
  const gradient = useMemo(() => {
    if (!total) return "conic-gradient(#e4e6fa 0 100%)";
    let cursor = 0;
    return `conic-gradient(${[...data].sort((a,b)=>b.value-a.value).map((entry)=>{const start=cursor;cursor+=entry.value/total*100;return `${entry.color} ${start}% ${cursor}%`;}).join(",")})`;
  }, [data,total]);
  if (!data.length) return null;
  return <div className="clay-donut-layout"><div className="clay-donut" role="img" aria-label={`Spending breakdown, ${formatMoney(total)} total`} style={{ background:gradient }}><span /></div><ul className="clay-donut-legend">{[...data].sort((a,b)=>b.value-a.value).slice(0,typeof window!=="undefined"&&window.innerWidth<640?4:undefined).map((entry)=> <li key={entry.name}><span className="clay-donut-dot" style={{background:entry.color}}/><span className="clay-donut-name">{entry.name}</span><strong>{formatMoney(entry.value)}</strong><small>{total?Math.round(entry.value/total*100):0}%</small></li>)}</ul></div>;
}

export const CategoryChart = DonutChart;

export function BarChart({ data }: { data: Array<{ label:string; value:number }> }) {
  const max=Math.max(1,...data.map((entry)=>entry.value));
  return <div className="clay-bars" role="img" aria-label="Monthly spending bars">{data.map((entry)=> <div className="clay-bar-column" key={entry.label}><div className="clay-bar-value">{formatMoney(entry.value)}</div><div className="clay-bar-track"><span style={{transform:`scaleY(${entry.value/max})`}} /></div><small>{entry.label}</small></div>)}</div>;
}

export function TrendChart({ data }: { data: Array<{ month:string; total:number }> }) {
  return <BarChart data={data.map((entry)=>({label:formatMonthLabel(entry.month).slice(0,3),value:entry.total}))} />;
}

export function ProgressTrack({ value, max = 100, label }: { value:number; max?:number; label?:string }) {
  const percentage=Math.max(0,Math.min(100,max?value/max*100:0));
  return <div className="clay-progress-track" role="progressbar" aria-label={label} aria-valuenow={Math.round(percentage)} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${percentage}%`}} /></div>;
}
