"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Info, Mail, MapPin, Phone, Plus, Search, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { STATUS_LABEL, STATUS_ORDER, formatDate, formatDateTime, formatEur, nextStatuses, normalize, orderTotal, parseNum } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { Button, Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, StatusBadge, cx, inputCls, useHashAction, useToast } from "@/components/ui";

export default function Orders() {
  const { db } = useStore();
  const [tab, setTab] = useState<OrderStatus | "">("");
  const [query, setQuery] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useHashAction((h) => {
    setCreating(h === "nova");
    setDetailId(h === "nova" ? null : h);
  });

  const { orders } = db!;
  const sorted = useMemo(() => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [orders]);
  const counts = useMemo(() => {
    const c: Partial<Record<OrderStatus, number>> = {};
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [orders]);
  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return sorted.filter((o) => (!tab || o.status === tab) && (!q || normalize(`${o.number} ${o.customer.name} ${o.customer.email}`).includes(q)));
  }, [sorted, tab, query]);
  const detail = orders.find((o) => o.id === detailId) ?? null;

  return (
    <>
      <PageHeader
        title="Objednávky"
        description="Prehľad objednávok, detail zákazníka a správa stavov. Spracovanie objednávky automaticky odpíše tovar zo skladu."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Nová objednávka</Button>}
      />

      <Card>
        <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-3" role="tablist" aria-label="Filtrovať podľa stavu">
          {(["", ...STATUS_ORDER] as const).map((s) => (
            <button
              key={s || "all"}
              role="tab"
              aria-selected={tab === s}
              onClick={() => setTab(s)}
              className={cx("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 text-sm font-semibold transition", tab === s ? "border-navy-900 text-navy-900" : "border-transparent text-slate-500 hover:text-navy-900")}
            >
              {s ? STATUS_LABEL[s] : "Všetky"}
              <span className={cx("num rounded-full px-1.5 text-[11px]", tab === s ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-500")}>{s ? counts[s] ?? 0 : orders.length}</span>
            </button>
          ))}
        </div>
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Číslo objednávky, zákazník alebo e-mail…" className={cx(inputCls, "pl-9")} aria-label="Hľadať objednávky" />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Žiadne objednávky" text="Pre zvolený filter sa nenašli žiadne objednávky." />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-4 py-3">Objednávka</th>
                    <th className="px-4 py-3">Zákazník</th>
                    <th className="px-4 py-3">Dátum</th>
                    <th className="px-4 py-3 text-right">Položky</th>
                    <th className="px-4 py-3 text-right">Suma</th>
                    <th className="px-4 py-3">Stav</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((o) => (
                    <tr key={o.id} onClick={() => setDetailId(o.id)} className="cursor-pointer transition hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <button onClick={(e) => { e.stopPropagation(); setDetailId(o.id); }} className="font-mono text-xs font-semibold text-navy-700 hover:underline">{o.number}</button>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{o.customer.name}</p>
                        <p className="text-xs text-slate-500">{o.customer.email}</p>
                      </td>
                      <td className="num px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(o.createdAt)}</td>
                      <td className="num px-4 py-3 text-right text-slate-600">{o.items.reduce((s, i) => s + i.quantity, 0)} ks</td>
                      <td className="num px-4 py-3 text-right font-bold text-navy-900">{formatEur(orderTotal(o))}</td>
                      <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((o) => (
                <li key={o.id}>
                  <button onClick={() => setDetailId(o.id)} className="w-full p-4 text-left hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-900">{o.customer.name}</p>
                        <p className="text-xs text-slate-500"><span className="font-mono">{o.number}</span> · {formatDate(o.createdAt)}</p>
                      </div>
                      <span className="num font-bold text-navy-900">{formatEur(orderTotal(o))}</span>
                    </div>
                    <div className="mt-2"><StatusBadge status={o.status} /></div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          Zobrazených <strong className="text-navy-900">{filtered.length}</strong> z {orders.length} objednávok
        </div>
      </Card>

      {detail && <OrderDetail order={detail} onClose={() => setDetailId(null)} />}
      {creating && <NewOrder onClose={() => setCreating(false)} onCreated={() => setTab("")} />}
    </>
  );
}

function OrderDetail({ order, onClose }: { order: Order; onClose: () => void }) {
  const { db, setOrderStatus, deleteOrder } = useStore();
  const toast = useToast();
  const [pending, setPending] = useState<OrderStatus | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const total = orderTotal(order);
  const options = nextStatuses(order.status);

  const change = (to: OrderStatus) => {
    const r = setOrderStatus(order.id, to);
    setPending(null);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError("");
    const stockNote = order.status === "nova" && to !== "zrusena" ? " Tovar bol odpísaný zo skladu." : to === "zrusena" && order.stockDeducted ? " Tovar bol vrátený na sklad." : "";
    toast("success", `Objednávka ${order.number}: ${STATUS_LABEL[to]}.${stockNote}`);
  };

  const effect = (to: OrderStatus) =>
    to === "zrusena"
      ? order.stockDeducted ? "Objednávka bude zrušená a odpísaný tovar sa vráti na sklad." : "Objednávka bude zrušená. Sklad sa nemení."
      : !order.stockDeducted ? "Tovar z objednávky sa odpíše zo skladu." : "Zmení sa len stav objednávky.";

  return (
    <>
      <Modal
        open
        wide
        onClose={onClose}
        title={`Objednávka ${order.number}`}
        description={`Prijatá ${formatDateTime(order.createdAt)}`}
        footer={
          <>
            <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700 sm:mr-auto" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" />Odstrániť</Button>
            <Button variant="secondary" onClick={onClose}>Zavrieť</Button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-5">
          <div className="space-y-5 md:col-span-3">
            <section>
              <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">Položky</h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {order.items.map((it) => {
                      const exists = db!.products.some((p) => p.id === it.productId);
                      return (
                        <tr key={it.productId}>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-navy-900">{it.name}</p>
                            <p className="font-mono text-[11px] text-slate-400">{it.sku}{!exists && <span className="ml-2 font-sans text-orange-600">produkt bol odstránený</span>}</p>
                          </td>
                          <td className="num px-3 py-2.5 text-right whitespace-nowrap text-slate-500">{it.quantity} × {formatEur(it.price)}</td>
                          <td className="num px-3 py-2.5 text-right font-semibold whitespace-nowrap text-navy-900">{formatEur(it.quantity * it.price)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-50">
                    <tr>
                      <td className="px-3 py-2 text-xs text-slate-500">Základ dane {formatEur(total / 1.23)} · DPH 23 % {formatEur(total - total / 1.23)}</td>
                      <td className="px-3 py-2 text-right text-sm font-semibold text-slate-600">Spolu</td>
                      <td className="num px-3 py-2 text-right text-base font-extrabold text-navy-900">{formatEur(total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              {order.note && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"><strong>Poznámka:</strong> {order.note}</p>}
            </section>

            <section>
              <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">Zákazník</h3>
              <div className="space-y-1.5 rounded-xl border border-slate-200 p-4 text-sm">
                <p className="font-semibold text-navy-900">{order.customer.name}</p>
                <p className="flex items-center gap-2 text-slate-600"><Mail className="size-3.5 text-slate-400" />{order.customer.email}</p>
                {order.customer.phone && <p className="flex items-center gap-2 text-slate-600"><Phone className="size-3.5 text-slate-400" />{order.customer.phone}</p>}
                <p className="flex items-center gap-2 text-slate-600"><MapPin className="size-3.5 text-slate-400" />{order.customer.address}</p>
              </div>
            </section>
          </div>

          <div className="space-y-5 md:col-span-2">
            <section>
              <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">Stav</h3>
              <div className="rounded-xl border border-slate-200 p-4">
                <StatusBadge status={order.status} />
                <p className="mt-2 text-xs text-slate-500">{order.stockDeducted ? "Tovar je odpísaný zo skladu." : order.status === "zrusena" ? "Objednávka nemá vplyv na sklad." : "Tovar zatiaľ nie je odpísaný zo skladu."}</p>
                {options.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {options.map((s) => (
                      <Button key={s} size="sm" variant={s === "zrusena" ? "secondary" : "primary"} className={s === "zrusena" ? "text-red-600" : ""} onClick={() => setPending(s)}>
                        {s === "zrusena" ? "Zrušiť objednávku" : `→ ${STATUS_LABEL[s]}`}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs font-medium text-slate-500">Konečný stav – ďalšie zmeny nie sú možné.</p>
                )}
                {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">{error}</p>}
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">História</h3>
              <ol className="relative space-y-3 border-l-2 border-slate-100 pl-4">
                {[...order.history].reverse().map((h, i) => (
                  <li key={i} className="relative">
                    <span className={cx("absolute top-1.5 -left-[21px] size-2.5 rounded-full ring-4 ring-white", i === 0 ? "bg-navy-700" : "bg-slate-300")} />
                    <p className="text-sm font-semibold text-navy-900">{STATUS_LABEL[h.status]}</p>
                    <p className="num text-xs text-slate-500">{formatDateTime(h.date)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending === "zrusena" ? "Zrušiť objednávku?" : `Zmeniť stav na „${pending ? STATUS_LABEL[pending] : ""}“?`}
        danger={pending === "zrusena"}
        confirmLabel={pending === "zrusena" ? "Zrušiť objednávku" : "Zmeniť stav"}
        message={pending && <>{effect(pending)} {pending === "zrusena" && "Zrušenie nie je možné vrátiť späť."}</>}
        onConfirm={() => pending && change(pending)}
      />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Odstrániť objednávku?"
        danger
        confirmLabel="Odstrániť"
        message={<>Objednávka <strong className="text-navy-900">{order.number}</strong> bude natrvalo odstránená.{order.stockDeducted && order.status === "spracovava" && " Tovar, ktorý ešte neopustil sklad, sa vráti na sklad."}</>}
        onConfirm={() => {
          const r = deleteOrder(order.id);
          setConfirmDelete(false);
          if (!r.ok) return setError(r.error);
          toast("success", `Objednávka ${order.number} bola odstránená.`);
          onClose();
        }}
      />
    </>
  );
}

type Line = { key: number; productId: string; quantity: string };

function NewOrder({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { db, addOrder } = useStore();
  const toast = useToast();
  const products = useMemo(() => [...db!.products].sort((a, b) => a.name.localeCompare(b.name, "sk")), [db]);
  const [c, setC] = useState({ name: "", email: "", phone: "", address: "" });
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([{ key: 1, productId: "", quantity: "1" }]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const total = lines.reduce((s, l) => {
    const p = products.find((x) => x.id === l.productId);
    const q = parseNum(l.quantity);
    return p && q > 0 ? s + p.price * q : s;
  }, 0);

  const setLine = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (c.name.trim().length < 3) err.name = "Zadajte meno a priezvisko.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) err.email = "Zadajte platný e-mail.";
    if (c.phone.trim() && !/^\+?[\d\s]{9,16}$/.test(c.phone.trim())) err.phone = "Telefón môže obsahovať len číslice, medzery a +.";
    if (c.address.trim().length < 5) err.address = "Zadajte doručovaciu adresu.";
    const seen = new Set<string>();
    lines.forEach((l) => {
      const q = parseNum(l.quantity);
      if (!l.productId) err[`p${l.key}`] = "Vyberte produkt.";
      else if (seen.has(l.productId)) err[`p${l.key}`] = "Produkt je už v objednávke.";
      seen.add(l.productId);
      if (!Number.isInteger(q) || q < 1 || q > 10_000) err[`q${l.key}`] = "Min. 1 ks";
    });
    setErrors(err);
    if (Object.keys(err).length) return;
    const r = addOrder(
      { name: c.name.trim(), email: c.email.trim(), phone: c.phone.trim(), address: c.address.trim() },
      lines.map((l) => ({ productId: l.productId, quantity: parseNum(l.quantity) })),
      note.trim(),
    );
    if (!r.ok) return setErrors({ form: r.error });
    toast("success", "Objednávka bola vytvorená v stave Nová.");
    onCreated();
    onClose();
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Nová objednávka"
      description="Ručné zadanie objednávky (napr. telefonickej). Tovar sa odpíše až pri spracovaní."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Zrušiť</Button>
          <Button type="submit" form="order-form">Vytvoriť objednávku · {formatEur(total)}</Button>
        </>
      }
    >
      <form id="order-form" onSubmit={submit} noValidate className="space-y-6">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">Zákazník</legend>
          <Field label="Meno a priezvisko *" error={errors.name}>
            {(id) => <input id={id} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} className={inputCls} aria-invalid={!!errors.name} maxLength={80} />}
          </Field>
          <Field label="E-mail *" error={errors.email}>
            {(id) => <input id={id} type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} placeholder="meno@email.example" className={inputCls} aria-invalid={!!errors.email} maxLength={120} />}
          </Field>
          <Field label="Telefón" error={errors.phone}>
            {(id) => <input id={id} type="tel" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} className={inputCls} aria-invalid={!!errors.phone} maxLength={20} />}
          </Field>
          <Field label="Doručovacia adresa *" error={errors.address}>
            {(id) => <input id={id} value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} placeholder="Ulica 1, Mesto" className={inputCls} aria-invalid={!!errors.address} maxLength={160} />}
          </Field>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">Produkty</legend>
          <div className="space-y-3">
            {lines.map((l) => {
              const p = products.find((x) => x.id === l.productId);
              const q = parseNum(l.quantity);
              return (
                <div key={l.key}>
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <select value={l.productId} onChange={(e) => setLine(l.key, { productId: e.target.value })} className={inputCls} aria-label="Produkt" aria-invalid={!!errors[`p${l.key}`]}>
                        <option value="">Vyberte produkt…</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name} – {formatEur(p.price)} ({p.quantity} ks)</option>)}
                      </select>
                      {errors[`p${l.key}`] && <p className="mt-1 text-xs font-medium text-red-600">{errors[`p${l.key}`]}</p>}
                    </div>
                    <div className="w-20">
                      <input value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} inputMode="numeric" className={cx(inputCls, "text-right")} aria-label="Množstvo" aria-invalid={!!errors[`q${l.key}`]} />
                      {errors[`q${l.key}`] && <p className="mt-1 text-xs font-medium text-red-600">{errors[`q${l.key}`]}</p>}
                    </div>
                    <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} disabled={lines.length === 1} className="mt-1 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:invisible" aria-label="Odobrať položku">
                      <X className="size-4" />
                    </button>
                  </div>
                  {p && q > p.quantity && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-orange-700"><Info className="size-3.5" />Na sklade je len {p.quantity} ks – objednávku nebude možné spracovať bez doplnenia.</p>
                  )}
                </div>
              );
            })}
          </div>
          <Button size="sm" variant="ghost" className="mt-3" onClick={() => setLines((ls) => [...ls, { key: Date.now(), productId: "", quantity: "1" }])}>
            <Plus className="size-3.5" />Pridať položku
          </Button>
        </fieldset>

        <Field label="Poznámka">
          {(id) => <textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={inputCls} maxLength={300} />}
        </Field>
        {errors.form && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{errors.form}</p>}
      </form>
    </Modal>
  );
}
