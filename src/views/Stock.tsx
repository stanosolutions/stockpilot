"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, History, PackagePlus, Search, SlidersHorizontal } from "lucide-react";
import { useStore } from "@/lib/store";
import { MOVEMENT_LABEL, formatDateTime, formatEur, formatNum, isLow, normalize, parseNum } from "@/lib/format";
import type { MovementType } from "@/lib/types";
import { Button, Card, CardHeader, EmptyState, Field, Modal, PageHeader, cx, inputCls, useHashAction, useToast } from "@/components/ui";

type Mode = "prijem" | "vydaj" | "uprava";
const MODE_META: Record<Mode, { title: string; desc: string; amountLabel: string; reasons: string[]; cta: string }> = {
  prijem: { title: "Príjem tovaru", desc: "Naskladnenie novej dodávky.", amountLabel: "Prijaté množstvo (ks) *", reasons: ["Dodávka od dodávateľa", "Vrátenie od zákazníka", "Presun z iného skladu"], cta: "Naskladniť" },
  vydaj: { title: "Odpis tovaru", desc: "Vyskladnenie mimo objednávok – poškodenie, strata, reklamácia.", amountLabel: "Odpisované množstvo (ks) *", reasons: ["Poškodenie pri manipulácii", "Reklamácia – vadný kus", "Strata / manko", "Interná spotreba"], cta: "Odpísať" },
  uprava: { title: "Úprava množstva", desc: "Ručné nastavenie stavu, napr. po inventúre.", amountLabel: "Nové skladové množstvo (ks) *", reasons: ["Inventúra", "Oprava chybného zápisu"], cta: "Uložiť stav" },
};

const typeStyle: Record<MovementType, string> = {
  prijem: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  vydaj: "bg-red-50 text-red-700 ring-red-600/20",
  uprava: "bg-navy-50 text-navy-700 ring-navy-600/20",
  objednavka: "bg-orange-50 text-orange-700 ring-orange-600/20",
  storno: "bg-sky-50 text-sky-700 ring-sky-600/20",
};

const PAGE = 25;

export default function Stock() {
  const { db } = useStore();
  const [form, setForm] = useState<{ mode: Mode; productId?: string } | null>(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<MovementType | "">("");
  const [limit, setLimit] = useState(PAGE);

  useHashAction((h) => {
    const [mode, id] = h.split(":");
    if (mode === "prijem" || mode === "vydaj" || mode === "uprava") setForm({ mode, productId: id });
  });

  const { products, movements } = db!;
  const totals = useMemo(() => ({
    cost: products.reduce((s, p) => s + p.quantity * p.cost, 0),
    retail: products.reduce((s, p) => s + p.quantity * p.price, 0),
    units: products.reduce((s, p) => s + p.quantity, 0),
  }), [products]);
  const low = products.filter(isLow).sort((a, b) => a.quantity - a.minQuantity - (b.quantity - b.minQuantity));

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return movements.filter((m) => (!type || m.type === type) && (!q || normalize(m.productName).includes(q) || normalize(m.sku).includes(q) || normalize(m.reason).includes(q)));
  }, [movements, query, type]);

  return (
    <>
      <PageHeader
        title="Sklad"
        description="Príjem, odpis a úpravy zásob. Každá zmena sa zapisuje do histórie pohybov."
        actions={
          <>
            <Button variant="accent" onClick={() => setForm({ mode: "prijem" })}><ArrowDownToLine className="size-4" />Príjem</Button>
            <Button variant="secondary" onClick={() => setForm({ mode: "vydaj" })}><ArrowUpFromLine className="size-4" />Odpis</Button>
            <Button variant="secondary" onClick={() => setForm({ mode: "uprava" })}><SlidersHorizontal className="size-4" />Úprava</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Hodnota skladu (nákup)" value={formatEur(totals.cost)} accent="bg-emerald-500" />
        <Stat label="Predajná hodnota" value={formatEur(totals.retail)} sub={`potenciálna marža ${formatEur(totals.retail - totals.cost)}`} accent="bg-navy-700" />
        <Stat label="Kusov na sklade" value={formatNum(totals.units)} sub={`${products.length} produktov`} accent="bg-navy-700" />
        <Stat label="Nízke zásoby" value={formatNum(low.length)} sub="produktov pod minimom" accent="bg-orange-500" />
      </div>

      <div className="mt-6 grid gap-6 2xl:grid-cols-3">
        <Card className="2xl:self-start">
          <CardHeader title="Prehľad nízkych zásob" subtitle="Zoradené podľa chýbajúceho množstva" />
          {low.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">Všetky produkty sú nad minimom.</p>
          ) : (
            <ul className="grid lg:grid-cols-2 2xl:grid-cols-1">
              {low.map((p) => (
                <li key={p.id} className="-mt-px flex items-center gap-3 border-t border-slate-100 px-5 py-3 lg:odd:border-r 2xl:odd:border-r-0">
                  <AlertTriangle className={cx("size-4 shrink-0", p.quantity === 0 ? "text-red-500" : "text-orange-500")} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-navy-900">{p.name}</p>
                    <p className="num text-xs text-slate-500">
                      <span className="font-mono">{p.sku}</span> · {p.quantity} / {p.minQuantity} ks · chýba <strong className="text-orange-700">{p.minQuantity - p.quantity}</strong>
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setForm({ mode: "prijem", productId: p.id })}><PackagePlus className="size-3.5" />Doplniť</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="min-w-0 2xl:col-span-2">
          <CardHeader title="História skladových pohybov" subtitle={`${formatNum(movements.length)} záznamov`} />
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} placeholder="Produkt, SKU alebo dôvod…" className={cx(inputCls, "pl-9")} aria-label="Hľadať v histórii" />
            </div>
            <select value={type} onChange={(e) => { setType(e.target.value as MovementType | ""); setLimit(PAGE); }} className={cx(inputCls, "sm:w-44")} aria-label="Typ pohybu">
              <option value="">Všetky typy</option>
              {(Object.keys(MOVEMENT_LABEL) as MovementType[]).map((t) => <option key={t} value={t}>{MOVEMENT_LABEL[t]}</option>)}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={History} title="Žiadne pohyby" text="Pre zvolené filtre neexistujú žiadne záznamy." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-4 py-3">Dátum</th>
                    <th className="px-4 py-3">Produkt</th>
                    <th className="px-4 py-3">Typ</th>
                    <th className="px-4 py-3 text-right">Pôvodne</th>
                    <th className="px-4 py-3 text-right">Nové</th>
                    <th className="px-4 py-3 text-right">Zmena</th>
                    <th className="px-4 py-3">Dôvod</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.slice(0, limit).map((m) => {
                    const diff = m.after - m.before;
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="num px-4 py-2.5 whitespace-nowrap text-slate-500">{formatDateTime(m.date)}</td>
                        <td className="px-4 py-2.5">
                          <p className="max-w-[220px] truncate font-semibold text-navy-900">{m.productName}</p>
                          <p className="font-mono text-[11px] text-slate-400">{m.sku}</p>
                        </td>
                        <td className="px-4 py-2.5"><span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", typeStyle[m.type])}>{MOVEMENT_LABEL[m.type]}</span></td>
                        <td className="num px-4 py-2.5 text-right text-slate-500">{m.before}</td>
                        <td className="num px-4 py-2.5 text-right font-semibold text-navy-900">{m.after}</td>
                        <td className={cx("num px-4 py-2.5 text-right font-bold", diff > 0 ? "text-emerald-600" : "text-red-600")}>{diff > 0 ? "+" : ""}{diff}</td>
                        <td className="max-w-[240px] truncate px-4 py-2.5 text-slate-600" title={m.reason}>{m.reason}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {filtered.length > limit && (
            <div className="border-t border-slate-100 p-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>Zobraziť ďalšie ({filtered.length - limit})</Button>
            </div>
          )}
        </Card>
      </div>

      {form && <StockForm key={`${form.mode}-${form.productId}`} mode={form.mode} productId={form.productId} onClose={() => setForm(null)} />}
    </>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(11,27,54,0.04)]">
      <div className={cx("absolute inset-y-0 left-0 w-1", accent)} />
      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{label}</p>
      <p className="num mt-2 text-2xl font-extrabold tracking-tight text-navy-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function StockForm({ mode: initialMode, productId, onClose }: { mode: Mode; productId?: string; onClose: () => void }) {
  const { db, moveStock } = useStore();
  const toast = useToast();
  const products = useMemo(() => [...db!.products].sort((a, b) => a.name.localeCompare(b.name, "sk")), [db]);
  const [mode, setMode] = useState(initialMode);
  const [pid, setPid] = useState(productId && products.some((p) => p.id === productId) ? productId : "");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState(MODE_META[initialMode].reasons[0]);
  const [errors, setErrors] = useState<{ pid?: string; amount?: string; reason?: string }>({});
  const meta = MODE_META[mode];
  const product = products.find((p) => p.id === pid);
  const n = parseNum(amount);
  const preview = product && Number.isInteger(n) ? (mode === "prijem" ? product.quantity + n : mode === "vydaj" ? product.quantity - n : n) : null;

  const switchMode = (m: Mode) => {
    setMode(m);
    setReason(MODE_META[m].reasons[0]);
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: typeof errors = {};
    if (!product) err.pid = "Vyberte produkt.";
    if (!Number.isInteger(n) || n < 0 || (mode !== "uprava" && n === 0) || n > 1_000_000)
      err.amount = mode === "uprava" ? "Zadajte celé číslo 0 alebo viac." : "Zadajte celé kladné číslo.";
    else if (mode === "vydaj" && product && n > product.quantity) err.amount = `Na sklade je len ${product.quantity} ks.`;
    if (reason.trim().length < 3) err.reason = "Uveďte dôvod zmeny (aspoň 3 znaky).";
    setErrors(err);
    if (Object.keys(err).length || !product) return;
    const r = moveStock(product.id, mode, n, reason.trim());
    if (!r.ok) return setErrors({ amount: r.error });
    toast("success", `${meta.title}: ${product.name} – nový stav ${preview} ks.`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={meta.title}
      description={meta.desc}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Zrušiť</Button>
          <Button type="submit" form="stock-form" variant={mode === "vydaj" ? "danger" : mode === "prijem" ? "accent" : "primary"}>{meta.cta}</Button>
        </>
      }
    >
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold" role="tablist" aria-label="Typ pohybu">
        {(Object.keys(MODE_META) as Mode[]).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => switchMode(m)} className={cx("rounded-md py-1.5 transition", mode === m ? "bg-white text-navy-900 shadow-sm" : "text-slate-500 hover:text-navy-900")}>
            {MODE_META[m].title.split(" ")[0]}
          </button>
        ))}
      </div>
      <form id="stock-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Produkt *" error={errors.pid}>
          {(id) => (
            <select id={id} value={pid} onChange={(e) => setPid(e.target.value)} className={inputCls} aria-invalid={!!errors.pid}>
              <option value="">Vyberte produkt…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku}) – {p.quantity} ks</option>)}
            </select>
          )}
        </Field>
        <Field label={meta.amountLabel} error={errors.amount}>
          {(id) => <input id={id} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" className={inputCls} aria-invalid={!!errors.amount} placeholder={mode === "uprava" && product ? String(product.quantity) : "0"} />}
        </Field>
        <Field label="Dôvod zmeny *" error={errors.reason}>
          {(id) => (
            <>
              <input id={id} value={reason} onChange={(e) => setReason(e.target.value)} list={`${id}-list`} className={inputCls} aria-invalid={!!errors.reason} maxLength={140} />
              <datalist id={`${id}-list`}>{meta.reasons.map((r) => <option key={r} value={r} />)}</datalist>
            </>
          )}
        </Field>
        {product && (
          <div className="flex items-center justify-between rounded-xl bg-navy-50 px-4 py-3 text-sm">
            <span className="text-slate-600">Aktuálny stav</span>
            <span className="num font-semibold text-navy-900">
              {product.quantity} ks
              {preview !== null && preview >= 0 && preview !== product.quantity && (
                <> → <span className={cx(preview < product.minQuantity ? "text-orange-600" : "text-emerald-600")}>{preview} ks</span></>
              )}
            </span>
          </div>
        )}
      </form>
    </Modal>
  );
}
