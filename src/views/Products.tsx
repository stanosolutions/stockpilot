"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useStore, type ProductInput } from "@/lib/store";
import { CATEGORIES, formatEur, formatNum, isLow, normalize, parseNum, plural } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Button, Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, StockBadge, cx, inputCls, useHashAction, useToast } from "@/components/ui";

type StockFilter = "all" | "low" | "out";

export default function Products() {
  const { db, deleteProduct } = useStore();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState<StockFilter>("all");
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  useHashAction((h) => h === "novy" && setEditing("new"));

  const { products, suppliers } = db!;
  const categories = useMemo(() => [...new Set([...CATEGORIES, ...products.map((p) => p.category)])].sort((a, b) => a.localeCompare(b, "sk")), [products]);
  const supplierName = (id: string | null) => suppliers.find((s) => s.id === id)?.name;

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return products.filter(
      (p) =>
        (!q || normalize(p.name).includes(q) || normalize(p.sku).includes(q)) &&
        (!category || p.category === category) &&
        (stock === "all" || (stock === "low" ? isLow(p) : p.quantity === 0)),
    );
  }, [products, query, category, stock]);

  const lowCount = products.filter(isLow).length;

  return (
    <>
      <PageHeader
        title="Produkty"
        description="Katalóg produktov s cenami, SKU kódmi a minimálnym skladovým množstvom."
        actions={<Button onClick={() => setEditing("new")}><Plus className="size-4" />Pridať produkt</Button>}
      />

      {lowCount > 0 && stock !== "low" && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2"><AlertTriangle className="size-4 shrink-0 text-orange-600" /><span><strong>{lowCount}</strong> {plural(lowCount, "produkt je", "produkty sú", "produktov je")} pod minimálnym skladovým množstvom.</span></span>
          <button onClick={() => setStock("low")} className="self-start text-xs font-bold text-orange-700 underline-offset-2 hover:underline sm:self-auto">Zobraziť len tieto</button>
        </div>
      )}

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Hľadať podľa názvu alebo SKU…" className={cx(inputCls, "pl-9")} aria-label="Hľadať produkty" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:flex">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={cx(inputCls, "md:w-44")} aria-label="Filtrovať podľa kategórie">
              <option value="">Všetky kategórie</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={stock} onChange={(e) => setStock(e.target.value as StockFilter)} className={cx(inputCls, "md:w-40")} aria-label="Filtrovať podľa stavu zásob">
              <option value="all">Všetky stavy</option>
              <option value="low">Nízky stav</option>
              <option value="out">Vypredané</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title={products.length ? "Nenašli sa žiadne produkty" : "Zatiaľ nemáte žiadne produkty"}
            text={products.length ? "Skúste upraviť vyhľadávanie alebo filtre." : "Pridajte prvý produkt do katalógu."}
            action={products.length ? <Button variant="secondary" onClick={() => { setQuery(""); setCategory(""); setStock("all"); }}>Zrušiť filtre</Button> : <Button onClick={() => setEditing("new")}><Plus className="size-4" />Pridať produkt</Button>}
          />
        ) : (
          <>
            {/* Tabuľka */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-4 py-3">Produkt</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Kategória</th>
                    <th className="px-4 py-3 text-right">Cena</th>
                    <th className="px-4 py-3 text-right">Sklad / min.</th>
                    <th className="px-4 py-3">Stav</th>
                    <th className="px-4 py-3"><span className="sr-only">Akcie</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => (
                    <tr key={p.id} className={cx("transition hover:bg-slate-50/70", isLow(p) && "bg-orange-50/30")}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{p.name}</p>
                        <p className="text-xs text-slate-500">{supplierName(p.supplierId) ?? <span className="italic">Bez dodávateľa</span>}</p>
                      </td>
                      <td className="px-4 py-3"><span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">{p.sku}</span></td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="num px-4 py-3 text-right">
                        <p className="font-semibold text-navy-900">{formatEur(p.price)}</p>
                        <p className="text-xs text-slate-400">nákup {formatEur(p.cost)}</p>
                      </td>
                      <td className="num px-4 py-3 text-right">
                        <span className={cx("font-bold", p.quantity === 0 ? "text-red-600" : isLow(p) ? "text-orange-600" : "text-navy-900")}>{formatNum(p.quantity)}</span>
                        <span className="text-slate-400"> / {formatNum(p.minQuantity)} ks</span>
                      </td>
                      <td className="px-4 py-3"><StockBadge product={p} /></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <IconBtn label={`Upraviť ${p.name}`} onClick={() => setEditing(p)}><Pencil className="size-4" /></IconBtn>
                          <IconBtn label={`Odstrániť ${p.name}`} danger onClick={() => setDeleting(p)}><Trash2 className="size-4" /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobil */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((p) => (
                <li key={p.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-navy-900">{p.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500"><span className="font-mono">{p.sku}</span> · {p.category}</p>
                    </div>
                    <StockBadge product={p} />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div className="num text-sm">
                      <span className="font-bold text-navy-900">{formatEur(p.price)}</span>
                      <span className="ml-3 text-slate-500">Sklad: <strong className={cx(isLow(p) ? "text-orange-600" : "text-navy-900")}>{p.quantity}</strong> / {p.minQuantity} ks</span>
                    </div>
                    <div className="flex gap-1">
                      <IconBtn label={`Upraviť ${p.name}`} onClick={() => setEditing(p)}><Pencil className="size-4" /></IconBtn>
                      <IconBtn label={`Odstrániť ${p.name}`} danger onClick={() => setDeleting(p)}><Trash2 className="size-4" /></IconBtn>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          Zobrazených <strong className="text-navy-900">{filtered.length}</strong> z {products.length} produktov
        </div>
      </Card>

      {editing && <ProductForm product={editing === "new" ? null : editing} categories={categories} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Odstrániť produkt?"
        danger
        confirmLabel="Odstrániť produkt"
        message={<>Produkt <strong className="text-navy-900">{deleting?.name}</strong> ({deleting?.sku}) bude natrvalo odstránený z katalógu. Existujúce objednávky a história pohybov si údaje o ňom ponechajú.</>}
        onConfirm={() => {
          if (!deleting) return;
          const r = deleteProduct(deleting.id);
          toast(r.ok ? "success" : "error", r.ok ? `Produkt „${deleting.name}“ bol odstránený.` : r.error);
          setDeleting(null);
        }}
      />
    </>
  );
}

export function IconBtn({ label, danger, onClick, children }: { label: string; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={cx("rounded-lg p-2 text-slate-400 transition", danger ? "hover:bg-red-50 hover:text-red-600" : "hover:bg-navy-50 hover:text-navy-900")}>
      {children}
    </button>
  );
}

type FormState = Record<"name" | "sku" | "category" | "price" | "cost" | "quantity" | "minQuantity" | "supplierId", string>;

function ProductForm({ product, categories, onClose }: { product: Product | null; categories: string[]; onClose: () => void }) {
  const { db, addProduct, updateProduct } = useStore();
  const toast = useToast();
  const [f, setF] = useState<FormState>(() => ({
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    category: product?.category ?? categories[0] ?? "",
    price: product ? String(product.price) : "",
    cost: product ? String(product.cost) : "",
    quantity: product ? String(product.quantity) : "0",
    minQuantity: product ? String(product.minQuantity) : "10",
    supplierId: product?.supplierId ?? "",
  }));
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Partial<FormState> = {};
    const price = parseNum(f.price), cost = parseNum(f.cost), qty = parseNum(f.quantity), min = parseNum(f.minQuantity);
    if (f.name.trim().length < 2) err.name = "Zadajte názov produktu (aspoň 2 znaky).";
    if (!/^[A-Za-z0-9-]{3,20}$/.test(f.sku.trim())) err.sku = "SKU musí mať 3–20 znakov: písmená, číslice alebo pomlčka.";
    if (!f.category.trim()) err.category = "Vyberte kategóriu.";
    if (!(price > 0) || price > 1_000_000) err.price = "Zadajte platnú predajnú cenu väčšiu ako 0 €.";
    if (!(cost >= 0) || cost > 1_000_000) err.cost = "Zadajte platnú nákupnú cenu (0 € alebo viac).";
    if (!product && (!Number.isInteger(qty) || qty < 0)) err.quantity = "Množstvo musí byť celé číslo 0 alebo viac.";
    if (!Number.isInteger(min) || min < 0) err.minQuantity = "Minimum musí byť celé číslo 0 alebo viac.";
    setErrors(err);
    if (Object.keys(err).length) return;

    const base = {
      name: f.name.trim(),
      sku: f.sku.trim().toUpperCase(),
      category: f.category.trim(),
      price: Math.round(price * 100) / 100,
      cost: Math.round(cost * 100) / 100,
      minQuantity: min,
      supplierId: f.supplierId || null,
    };
    const r = product ? updateProduct(product.id, base) : addProduct({ ...base, quantity: qty } satisfies ProductInput);
    if (!r.ok) {
      setErrors({ sku: r.error });
      return;
    }
    toast("success", product ? "Zmeny produktu boli uložené." : `Produkt „${base.name}“ bol pridaný.`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={product ? "Upraviť produkt" : "Nový produkt"}
      description={product ? `SKU ${product.sku}` : "Vyplňte údaje o novom produkte."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Zrušiť</Button>
          <Button type="submit" form="product-form">{product ? "Uložiť zmeny" : "Pridať produkt"}</Button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Názov produktu *" error={errors.name} className="sm:col-span-2">
          {(id) => <input id={id} value={f.name} onChange={set("name")} className={inputCls} aria-invalid={!!errors.name} maxLength={120} />}
        </Field>
        <Field label="SKU kód *" error={errors.sku} hint="Napr. EL-1007">
          {(id) => <input id={id} value={f.sku} onChange={set("sku")} className={cx(inputCls, "font-mono uppercase")} aria-invalid={!!errors.sku} maxLength={20} />}
        </Field>
        <Field label="Kategória *" error={errors.category}>
          {(id) => (
            <select id={id} value={f.category} onChange={set("category")} className={inputCls} aria-invalid={!!errors.category}>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          )}
        </Field>
        <Field label="Predajná cena s DPH (€) *" error={errors.price}>
          {(id) => <input id={id} value={f.price} onChange={set("price")} inputMode="decimal" placeholder="0,00" className={inputCls} aria-invalid={!!errors.price} />}
        </Field>
        <Field label="Nákupná cena (€) *" error={errors.cost}>
          {(id) => <input id={id} value={f.cost} onChange={set("cost")} inputMode="decimal" placeholder="0,00" className={inputCls} aria-invalid={!!errors.cost} />}
        </Field>
        <Field label={product ? "Skladové množstvo" : "Počiatočné množstvo (ks) *"} error={errors.quantity} hint={product ? "Množstvo meníte v sekcii Sklad, aby sa zapísala história." : undefined}>
          {(id) => <input id={id} value={f.quantity} onChange={set("quantity")} inputMode="numeric" disabled={!!product} className={inputCls} aria-invalid={!!errors.quantity} />}
        </Field>
        <Field label="Minimálne množstvo (ks) *" error={errors.minQuantity} hint="Pod touto hranicou sa zobrazí upozornenie.">
          {(id) => <input id={id} value={f.minQuantity} onChange={set("minQuantity")} inputMode="numeric" className={inputCls} aria-invalid={!!errors.minQuantity} />}
        </Field>
        <Field label="Dodávateľ" className="sm:col-span-2">
          {(id) => (
            <select id={id} value={f.supplierId} onChange={set("supplierId")} className={inputCls}>
              <option value="">Bez dodávateľa</option>
              {db!.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
