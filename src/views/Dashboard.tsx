"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, ArrowUpRight, Boxes, ClipboardList, Euro, Package, PackagePlus } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatDateTime, formatEur, formatNum, isLow, orderTotal, plural } from "@/lib/format";
import { BarList, TrendChart } from "@/components/charts";
import { Card, CardHeader, PageHeader, StatusBadge, cx } from "@/components/ui";

const DAY = 86_400_000;
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default function Dashboard() {
  const { db } = useStore();
  const [metric, setMetric] = useState<"count" | "revenue">("count");
  const [now] = useState(() => Date.now());

  const stats = useMemo(() => {
    const { products, orders, suppliers } = db!;
    const valueCost = products.reduce((s, p) => s + p.quantity * p.cost, 0);
    const valueRetail = products.reduce((s, p) => s + p.quantity * p.price, 0);
    const low = products.filter(isLow).sort((a, b) => a.quantity / Math.max(1, a.minQuantity) - b.quantity / Math.max(1, b.minQuantity));
    const active = orders.filter((o) => o.status !== "zrusena");
    const last30 = orders.filter((o) => now - new Date(o.createdAt).getTime() < 30 * DAY);
    const prev30 = orders.filter((o) => {
      const age = now - new Date(o.createdAt).getTime();
      return age >= 30 * DAY && age < 60 * DAY;
    });

    // denná séria za 30 dní
    const buckets = new Map<string, { count: number; revenue: number }>();
    for (const o of orders) {
      const k = dayKey(new Date(o.createdAt));
      const b = buckets.get(k) ?? { count: 0, revenue: 0 };
      b.count++;
      if (o.status !== "zrusena") b.revenue += orderTotal(o);
      buckets.set(k, b);
    }
    const series = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now - (29 - i) * DAY);
      const b = buckets.get(dayKey(d)) ?? { count: 0, revenue: 0 };
      return {
        label: d.toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }),
        fullLabel: d.toLocaleDateString("sk-SK", { weekday: "long", day: "numeric", month: "long" }),
        ...b,
      };
    });

    const sold = new Map<string, { label: string; sub: string; value: number; revenue: number }>();
    for (const o of active)
      for (const it of o.items) {
        const s = sold.get(it.sku) ?? { label: it.name, sub: it.sku, value: 0, revenue: 0 };
        s.value += it.quantity;
        s.revenue += it.quantity * it.price;
        sold.set(it.sku, s);
      }
    const top = [...sold.values()].sort((a, b) => b.value - a.value).slice(0, 6).map((s) => ({ ...s, extra: formatEur(s.revenue) }));

    return {
      valueCost, valueRetail, low, last30, prev30, series, top,
      categories: new Set(products.map((p) => p.category)).size,
      newCount: orders.filter((o) => o.status === "nova").length,
      revenue30: last30.filter((o) => o.status !== "zrusena").reduce((s, o) => s + orderTotal(o), 0),
      supplierName: (id: string | null) => suppliers.find((s) => s.id === id)?.name ?? "Bez dodávateľa",
      recent: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
    };
  }, [db, now]);

  const { products, orders } = db!;
  const delta = stats.prev30.length ? Math.round(((stats.last30.length - stats.prev30.length) / stats.prev30.length) * 100) : null;
  const outOfStock = stats.low.filter((p) => p.quantity === 0).length;

  return (
    <>
      <PageHeader
        title="Prehľad"
        description={`Stav skladu a objednávok k ${new Date().toLocaleDateString("sk-SK", { day: "numeric", month: "long", year: "numeric" })}.`}
        actions={
          <>
            <Link href="/sklad#prijem" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-900 shadow-xs hover:bg-slate-50"><PackagePlus className="size-4" />Príjem tovaru</Link>
            <Link href="/objednavky#nova" className="inline-flex h-10 items-center gap-2 rounded-lg bg-navy-900 px-4 text-sm font-semibold text-white shadow-sm hover:bg-navy-800"><ClipboardList className="size-4" />Nová objednávka</Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Package} label="Produkty v katalógu" value={formatNum(products.length)} sub={`v ${stats.categories} kategóriách`} href="/produkty" />
        <Kpi icon={Euro} label="Hodnota skladu" value={formatEur(stats.valueCost)} sub={`v nákupných cenách · predajná ${formatEur(stats.valueRetail)}`} href="/sklad" tone="green" />
        <Kpi
          icon={ClipboardList}
          label="Prijaté objednávky"
          value={formatNum(orders.length)}
          sub={
            <>
              {stats.last30.length} za 30 dní
              {delta !== null && <span className={cx("ml-1.5 font-bold", delta >= 0 ? "text-emerald-600" : "text-orange-600")}>{delta >= 0 ? "+" : ""}{delta} %</span>}
              {stats.newCount > 0 && <> · {stats.newCount} {plural(stats.newCount, "nová", "nové", "nových")}</>}
            </>
          }
          href="/objednavky"
        />
        <Kpi icon={AlertTriangle} label="Nízky stav zásob" value={formatNum(stats.low.length)} sub={outOfStock ? `z toho ${outOfStock} vypredaných` : "pod nastaveným minimom"} href="/sklad" tone={stats.low.length ? "orange" : undefined} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Vývoj objednávok"
            subtitle={metric === "count" ? "Počet prijatých objednávok za posledných 30 dní" : `Tržby bez zrušených objednávok · spolu ${formatEur(stats.revenue30)}`}
            action={
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold" role="tablist" aria-label="Metrika grafu">
                {(["count", "revenue"] as const).map((m) => (
                  <button key={m} role="tab" aria-selected={metric === m} onClick={() => setMetric(m)} className={cx("rounded-md px-3 py-1.5 transition", metric === m ? "bg-white text-navy-900 shadow-sm" : "text-slate-500 hover:text-navy-900")}>
                    {m === "count" ? "Počet" : "Tržby"}
                  </button>
                ))}
              </div>
            }
          />
          <div className="px-3 pt-4 pb-2 sm:px-5">
            <TrendChart money={metric === "revenue"} data={stats.series.map((s) => ({ label: s.label, fullLabel: s.fullLabel, value: metric === "count" ? s.count : Math.round(s.revenue * 100) / 100 }))} />
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Najpredávanejšie produkty" subtitle="Predané kusy, bez zrušených objednávok" />
          <div className="px-5 py-5">
            {stats.top.length ? <BarList data={stats.top} /> : <p className="py-10 text-center text-sm text-slate-500">Zatiaľ žiadne predaje.</p>}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Posledné objednávky" action={<Link href="/objednavky" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-600 hover:text-navy-900">Všetky objednávky <ArrowRight className="size-3.5" /></Link>} />
          <ul className="divide-y divide-slate-100">
            {stats.recent.map((o) => (
              <li key={o.id}>
                <Link href={`/objednavky#${o.id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50 sm:gap-4">
                  <div className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-navy-50 text-xs font-bold text-navy-700 sm:flex">
                    {o.customer.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-navy-900">{o.customer.name}</p>
                    <p className="truncate text-xs text-slate-500"><span className="font-mono">{o.number}</span> · {formatDateTime(o.createdAt)}</p>
                  </div>
                  <span className="hidden sm:block"><StatusBadge status={o.status} /></span>
                  <span className="num w-20 text-right text-sm font-bold text-navy-900 sm:w-24">{formatEur(orderTotal(o))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Treba doplniť" subtitle="Produkty pod minimálnym skladovým množstvom" action={stats.low.length > 0 && <span className="num rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700">{stats.low.length}</span>} />
          {stats.low.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Boxes className="size-5" /></div>
              <p className="text-sm font-semibold text-navy-900">Všetky zásoby sú v poriadku</p>
              <p className="text-xs text-slate-500">Žiadny produkt nie je pod minimom.</p>
            </div>
          ) : (
            <ul className="max-h-[400px] divide-y divide-slate-100 overflow-y-auto">
              {stats.low.map((p) => {
                const pct = Math.min(100, (p.quantity / Math.max(1, p.minQuantity)) * 100);
                return (
                  <li key={p.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-navy-900">{p.name}</p>
                      <p className="truncate text-xs text-slate-500">{stats.supplierName(p.supplierId)}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div className={cx("h-full rounded-full", p.quantity === 0 ? "bg-red-500" : "bg-orange-500")} style={{ width: `${Math.max(pct, 3)}%` }} />
                        </div>
                        <span className="num shrink-0 text-xs font-semibold text-slate-600">{p.quantity} / {p.minQuantity} ks</span>
                      </div>
                    </div>
                    <Link href={`/sklad#prijem:${p.id}`} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-emerald-300 hover:bg-emerald-50">
                      Doplniť <ArrowUpRight className="size-3.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Kpi({ icon: Icon, label, value, sub, href, tone }: { icon: React.ElementType; label: string; value: string; sub: React.ReactNode; href: string; tone?: "green" | "orange" }) {
  return (
    <Link href={href} className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(11,27,54,0.04)] transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={cx("absolute inset-x-0 top-0 h-0.5", tone === "green" ? "bg-emerald-500" : tone === "orange" ? "bg-orange-500" : "bg-navy-700")} />
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <span className={cx("flex size-9 items-center justify-center rounded-xl", tone === "green" ? "bg-emerald-50 text-emerald-600" : tone === "orange" ? "bg-orange-50 text-orange-600" : "bg-navy-50 text-navy-700")}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="num mt-3 text-[26px] font-extrabold tracking-tight text-navy-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </Link>
  );
}
