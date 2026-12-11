"use client";

import { useEffect, useRef, useState } from "react";
import { formatEur, formatEurShort, formatNum } from "@/lib/format";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export type TrendPoint = { label: string; fullLabel: string; value: number };

/** Plošný graf s jednou sériou, hover crosshair + tooltip. */
export function TrendChart({ data, money }: { data: TrendPoint[]; money?: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 240;
  const pad = { t: 16, r: 12, b: 28, l: money ? 56 : 36 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = H - pad.t - pad.b;

  const rawMax = Math.max(1, ...data.map((d) => d.value));
  const step = niceStep(rawMax / 4);
  const max = Math.ceil(rawMax / step) * step;
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);

  const x = (i: number) => pad.l + (data.length <= 1 ? 0 : (i / (data.length - 1)) * w);
  const y = (v: number) => pad.t + h - (v / max) * h;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join("");
  const area = data.length ? `${line}L${x(data.length - 1)},${pad.t + h}L${x(0)},${pad.t + h}Z` : "";
  const fmt = (v: number) => (money ? formatEurShort(v) : formatNum(v));
  const labelEvery = Math.ceil(data.length / Math.max(2, Math.floor(w / 70)));

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1)))));
  };

  const hd = hover != null ? data[hover] : null;

  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label="Graf vývoja objednávok" className="overflow-visible">
          <defs>
            <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2a4f8f" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2a4f8f" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={pad.l + w} y1={y(t)} y2={y(t)} stroke="#e8ecf2" strokeDasharray={t ? "3 4" : undefined} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-slate-400 text-[11px]">{fmt(t)}</text>
            </g>
          ))}
          {data.map((d, i) =>
            (i % labelEvery === 0 && data.length - 1 - i >= labelEvery * 0.6) || i === data.length - 1 ? (
              <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-slate-400 text-[11px]">{d.label}</text>
            ) : null,
          )}
          <path d={area} fill="url(#trend-fill)" />
          <path d={line} fill="none" stroke="#1c3a6e" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {hd && hover != null && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} stroke="#94a3b8" strokeDasharray="3 3" />
              <circle cx={x(hover)} cy={y(hd.value)} r={5} fill="#1c3a6e" stroke="#fff" strokeWidth={2} />
            </>
          )}
          <rect x={pad.l} y={pad.t} width={w} height={h} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
      )}
      {hd && hover != null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-navy-900 px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: Math.min(Math.max(x(hover), 70), width - 70), top: y(hd.value) - 10 }}
        >
          <div className="text-navy-200">{hd.fullLabel}</div>
          <div className="num text-sm font-bold">{money ? formatEur(hd.value) : `${formatNum(hd.value)} obj.`}</div>
        </div>
      )}
    </div>
  );
}

function niceStep(raw: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/** Horizontálne pruhy – priame popisky, bez legendy (jedna séria). */
export function BarList({ data }: { data: { label: string; sub: string; value: number; extra: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3.5">
      {data.map((d, i) => (
        <li key={d.label} className="group" title={`${d.label}: ${formatNum(d.value)} ks · ${d.extra}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="num w-4 shrink-0 text-xs font-bold text-slate-400">{i + 1}</span>
              <span className="truncate font-semibold text-navy-900">{d.label}</span>
              <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">{d.sub}</span>
            </span>
            <span className="num shrink-0 font-bold text-navy-900">
              {formatNum(d.value)} <span className="text-xs font-medium text-slate-400">ks</span>
            </span>
          </div>
          <div className="ml-6 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-navy-700 transition-[width] duration-500 group-hover:bg-navy-600" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
