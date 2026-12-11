"use client";

import { useMemo, useState } from "react";
import { Building2, Link2, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2, Truck, UserRound } from "lucide-react";
import { useStore, type SupplierInput } from "@/lib/store";
import { formatEur, isLow, normalize, plural } from "@/lib/format";
import type { Supplier } from "@/lib/types";
import { Button, ConfirmDialog, EmptyState, Field, Modal, PageHeader, cx, inputCls, useToast } from "@/components/ui";
import { IconBtn } from "./Products";

export default function Suppliers() {
  const { db, deleteSupplier } = useStore();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const [assigning, setAssigning] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);

  const { suppliers, products } = db!;
  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return suppliers.filter((s) => !q || normalize(`${s.name} ${s.contactPerson} ${s.email} ${s.ico}`).includes(q));
  }, [suppliers, query]);
  const unassigned = products.filter((p) => !p.supplierId).length;
  const deletingCount = deleting ? products.filter((p) => p.supplierId === deleting.id).length : 0;

  return (
    <>
      <PageHeader
        title="Dodávatelia"
        description="Kontakty na dodávateľov a priradenie produktov, ktoré od nich odoberáte."
        actions={<Button onClick={() => setEditing("new")}><Plus className="size-4" />Pridať dodávateľa</Button>}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Hľadať dodávateľa, kontakt alebo IČO…" className={cx(inputCls, "pl-9")} aria-label="Hľadať dodávateľov" />
        </div>
        {unassigned > 0 && <p className="text-xs text-slate-500"><strong className="text-orange-600">{unassigned}</strong> {plural(unassigned, "produkt nemá", "produkty nemajú", "produktov nemá")} priradeného dodávateľa</p>}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <EmptyState icon={Truck} title={suppliers.length ? "Nenašiel sa žiadny dodávateľ" : "Zatiaľ nemáte dodávateľov"} text={suppliers.length ? "Skúste iný výraz." : "Pridajte prvého dodávateľa."} />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((s) => {
            const own = products.filter((p) => p.supplierId === s.id);
            const value = own.reduce((sum, p) => sum + p.quantity * p.cost, 0);
            const low = own.filter(isLow).length;
            return (
              <article key={s.id} className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(11,27,54,0.04)]">
                <div className="flex items-start gap-3 p-5 pb-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-extrabold text-white">
                    {s.name.replace(/[^A-Za-zÀ-ž ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-bold text-navy-900">{s.name}</h2>
                    <p className="text-xs text-slate-500">{s.ico ? `IČO ${s.ico}` : "IČO neuvedené"}</p>
                  </div>
                  <div className="flex">
                    <IconBtn label={`Upraviť ${s.name}`} onClick={() => setEditing(s)}><Pencil className="size-4" /></IconBtn>
                    <IconBtn label={`Odstrániť ${s.name}`} danger onClick={() => setDeleting(s)}><Trash2 className="size-4" /></IconBtn>
                  </div>
                </div>
                <dl className="space-y-2 px-5 text-sm">
                  {s.contactPerson && <Row icon={UserRound}>{s.contactPerson}</Row>}
                  <Row icon={Mail}><a href={`mailto:${s.email}`} className="text-navy-700 hover:underline">{s.email}</a></Row>
                  <Row icon={Phone}><a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:underline">{s.phone}</a></Row>
                  <Row icon={MapPin}>{s.address}</Row>
                </dl>
                {s.note && <p className="mx-5 mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{s.note}</p>}

                <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-y border-slate-100 text-center">
                  <Metric label="Produkty" value={String(own.length)} />
                  <Metric label="Hodnota" value={formatEur(value)} />
                  <Metric label="Nízky stav" value={String(low)} warn={low > 0} />
                </div>
                <div className="flex-1 px-5 py-4">
                  {own.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {own.slice(0, 6).map((p) => (
                        <span key={p.id} className={cx("rounded-md px-2 py-0.5 text-xs", isLow(p) ? "bg-orange-50 text-orange-800" : "bg-slate-100 text-slate-700")} title={`${p.sku} · ${p.quantity} ks`}>{p.name}</span>
                      ))}
                      {own.length > 6 && <span className="px-1 py-0.5 text-xs text-slate-500">+{own.length - 6} ďalších</span>}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">Zatiaľ nemá priradené produkty.</p>
                  )}
                </div>
                <div className="border-t border-slate-100 p-3">
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => setAssigning(s)}><Link2 className="size-3.5" />Priradiť produkty</Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && <SupplierForm supplier={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {assigning && <AssignProducts supplier={assigning} onClose={() => setAssigning(null)} />}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Odstrániť dodávateľa?"
        danger
        confirmLabel="Odstrániť"
        message={<>Dodávateľ <strong className="text-navy-900">{deleting?.name}</strong> bude odstránený.{deletingCount > 0 && <> {deletingCount} {plural(deletingCount, "produkt zostane", "produkty zostanú", "produktov zostane")} bez priradeného dodávateľa.</>}</>}
        onConfirm={() => {
          if (!deleting) return;
          const r = deleteSupplier(deleting.id);
          toast(r.ok ? "success" : "error", r.ok ? `Dodávateľ „${deleting.name}“ bol odstránený.` : r.error);
          setDeleting(null);
        }}
      />
    </>
  );
}

function Row({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 text-slate-600">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Metric({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="px-2 py-3">
      <p className={cx("num text-sm font-bold", warn ? "text-orange-600" : "text-navy-900")}>{value}</p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}

function SupplierForm({ supplier, onClose }: { supplier: Supplier | null; onClose: () => void }) {
  const { addSupplier, updateSupplier } = useStore();
  const toast = useToast();
  const [f, setF] = useState<SupplierInput>(() => ({
    name: supplier?.name ?? "",
    contactPerson: supplier?.contactPerson ?? "",
    email: supplier?.email ?? "",
    phone: supplier?.phone ?? "",
    address: supplier?.address ?? "",
    ico: supplier?.ico ?? "",
    note: supplier?.note ?? "",
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof SupplierInput, string>>>({});
  const set = (k: keyof SupplierInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])) as SupplierInput;
    const err: typeof errors = {};
    if (t.name.length < 2) err.name = "Zadajte názov firmy.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.email)) err.email = "Zadajte platný e-mail.";
    if (!/^\+?[\d\s]{9,16}$/.test(t.phone)) err.phone = "Zadajte platné telefónne číslo.";
    if (t.address.length < 5) err.address = "Zadajte adresu.";
    if (t.ico && !/^\d{6,8}$/.test(t.ico.replace(/\s/g, ""))) err.ico = "IČO má 6–8 číslic.";
    setErrors(err);
    if (Object.keys(err).length) return;
    const r = supplier ? updateSupplier(supplier.id, t) : addSupplier(t);
    if (!r.ok) return setErrors({ name: r.error });
    toast("success", supplier ? "Údaje dodávateľa boli uložené." : `Dodávateľ „${t.name}“ bol pridaný.`);
    onClose();
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={supplier ? "Upraviť dodávateľa" : "Nový dodávateľ"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Zrušiť</Button>
          <Button type="submit" form="supplier-form">{supplier ? "Uložiť zmeny" : "Pridať dodávateľa"}</Button>
        </>
      }
    >
      <form id="supplier-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Názov firmy *" error={errors.name} className="sm:col-span-2">
          {(id) => <input id={id} value={f.name} onChange={set("name")} className={inputCls} aria-invalid={!!errors.name} maxLength={100} />}
        </Field>
        <Field label="Kontaktná osoba">
          {(id) => <input id={id} value={f.contactPerson} onChange={set("contactPerson")} className={inputCls} maxLength={80} />}
        </Field>
        <Field label="IČO" error={errors.ico}>
          {(id) => <input id={id} value={f.ico} onChange={set("ico")} inputMode="numeric" className={inputCls} aria-invalid={!!errors.ico} maxLength={10} />}
        </Field>
        <Field label="E-mail *" error={errors.email}>
          {(id) => <input id={id} type="email" value={f.email} onChange={set("email")} className={inputCls} aria-invalid={!!errors.email} maxLength={120} />}
        </Field>
        <Field label="Telefón *" error={errors.phone}>
          {(id) => <input id={id} type="tel" value={f.phone} onChange={set("phone")} placeholder="+421 900 000 000" className={inputCls} aria-invalid={!!errors.phone} maxLength={20} />}
        </Field>
        <Field label="Adresa *" error={errors.address} className="sm:col-span-2">
          {(id) => <input id={id} value={f.address} onChange={set("address")} className={inputCls} aria-invalid={!!errors.address} maxLength={160} />}
        </Field>
        <Field label="Poznámka" className="sm:col-span-2">
          {(id) => <textarea id={id} value={f.note} onChange={set("note")} rows={2} className={inputCls} maxLength={300} />}
        </Field>
      </form>
    </Modal>
  );
}

function AssignProducts({ supplier, onClose }: { supplier: Supplier; onClose: () => void }) {
  const { db, assignProducts } = useStore();
  const toast = useToast();
  const products = useMemo(() => [...db!.products].sort((a, b) => a.name.localeCompare(b.name, "sk")), [db]);
  const [selected, setSelected] = useState(() => new Set(products.filter((p) => p.supplierId === supplier.id).map((p) => p.id)));
  const [query, setQuery] = useState("");
  const q = normalize(query.trim());
  const visible = products.filter((p) => !q || normalize(`${p.name} ${p.sku}`).includes(q));
  const otherName = (id: string | null) => db!.suppliers.find((s) => s.id === id)?.name;

  const toggle = (id: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Priradiť produkty"
      description={supplier.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Zrušiť</Button>
          <Button
            onClick={() => {
              const r = assignProducts(supplier.id, [...selected]);
              toast(r.ok ? "success" : "error", r.ok ? `Priradené produkty: ${selected.size}.` : r.error);
              onClose();
            }}
          >
            Uložiť ({selected.size})
          </Button>
        </>
      }
    >
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtrovať produkty…" className={cx(inputCls, "pl-9")} aria-label="Filtrovať produkty" />
      </div>
      <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
        {visible.map((p) => {
          const other = p.supplierId && p.supplierId !== supplier.id ? otherName(p.supplierId) : null;
          return (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-slate-50">
                <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="size-4 rounded accent-navy-900" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-navy-900">{p.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    <span className="font-mono">{p.sku}</span>
                    {other && <span className={cx(selected.has(p.id) ? "text-orange-700" : "")}> · {selected.has(p.id) ? "presunie sa od" : "dodáva"} {other}</span>}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
        {visible.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500"><Building2 className="mx-auto mb-1 size-5 text-slate-300" />Žiadne produkty</li>}
      </ul>
    </Modal>
  );
}
