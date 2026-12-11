"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createSeed } from "./seed";
import { STATUS_LABEL, nextStatuses, normalize, uid } from "./format";
import type { Customer, Db, Movement, MovementType, Order, OrderStatus, Product, Supplier } from "./types";

const KEY = "stockpilot-demo-v1";

export type Result = { ok: true } | { ok: false; error: string };
export type ProductInput = Omit<Product, "id">;
export type SupplierInput = Omit<Supplier, "id">;

function movement(p: Product, before: number, after: number, type: MovementType, reason: string): Movement {
  return { id: uid(), date: new Date().toISOString(), productId: p.id, productName: p.name, sku: p.sku, type, before, after, reason };
}

/** Odpíše alebo vráti tovar objednávky. Vracia nový Db alebo chybovú hlášku. */
function applyOrderStock(db: Db, order: Order, direction: -1 | 1): Db | string {
  const products = db.products.map((p) => ({ ...p }));
  const movements: Movement[] = [];
  for (const it of order.items) {
    const p = products.find((x) => x.id === it.productId);
    if (!p) {
      if (direction === -1) return `Produkt ${it.sku} už neexistuje – objednávku nie je možné spracovať.`;
      continue; // pri vrátení zmazaný produkt preskočíme
    }
    if (direction === -1 && p.quantity < it.quantity)
      return `Nedostatok tovaru: ${p.name} (na sklade ${p.quantity} ks, potrebných ${it.quantity} ks).`;
    const before = p.quantity;
    p.quantity += direction * it.quantity;
    movements.push(movement(p, before, p.quantity, direction === -1 ? "objednavka" : "storno",
      direction === -1 ? `Objednávka ${order.number}` : `Vrátenie – objednávka ${order.number}`));
  }
  return { ...db, products, movements: [...movements, ...db.movements] };
}

function isDb(v: unknown): v is Db {
  const d = v as Db;
  return !!d && d.version === 1 && [d.products, d.suppliers, d.orders, d.movements].every(Array.isArray);
}

function useStoreValue() {
  const [db, setDb] = useState<Db | null>(null);
  const ref = useRef<Db | null>(null);

  useEffect(() => {
    let data: Db | null = null;
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (isDb(parsed)) data = parsed;
    } catch {
      /* poškodené dáta – načítame demo */
    }
    ref.current = data ?? createSeed();
    setDb(ref.current); // localStorage je dostupný až po mounte
  }, []);

  useEffect(() => {
    if (!db) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* plné úložisko – zmeny ostanú aspoň v pamäti */
    }
  }, [db]);

  const commit = useCallback((fn: (d: Db) => Db | string): Result => {
    const cur = ref.current;
    if (!cur) return { ok: false, error: "Údaje sa ešte načítavajú." };
    const next = fn(cur);
    if (typeof next === "string") return { ok: false, error: next };
    ref.current = next;
    setDb(next);
    return { ok: true };
  }, []);

  const actions = useMemo(() => {
    const skuTaken = (d: Db, sku: string, exceptId?: string) =>
      d.products.some((p) => p.id !== exceptId && normalize(p.sku) === normalize(sku));

    return {
      addProduct: (input: ProductInput) =>
        commit((d) => {
          if (skuTaken(d, input.sku)) return `SKU ${input.sku} už používa iný produkt.`;
          const p: Product = { ...input, id: uid() };
          const mv = p.quantity > 0 ? [movement(p, 0, p.quantity, "prijem", "Počiatočný stav skladu")] : [];
          return { ...d, products: [p, ...d.products], movements: [...mv, ...d.movements] };
        }),

      updateProduct: (id: string, input: Omit<ProductInput, "quantity">) =>
        commit((d) => {
          if (skuTaken(d, input.sku, id)) return `SKU ${input.sku} už používa iný produkt.`;
          return { ...d, products: d.products.map((p) => (p.id === id ? { ...p, ...input } : p)) };
        }),

      deleteProduct: (id: string) => commit((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) })),

      moveStock: (productId: string, type: "prijem" | "vydaj" | "uprava", value: number, reason: string) =>
        commit((d) => {
          const p = d.products.find((x) => x.id === productId);
          if (!p) return "Produkt neexistuje.";
          const before = p.quantity;
          let after: number;
          if (type === "prijem") after = before + value;
          else if (type === "vydaj") {
            if (value > before) return `Nedostatok tovaru – na sklade je len ${before} ks.`;
            after = before - value;
          } else {
            if (value === before) return "Nové množstvo je rovnaké ako aktuálne.";
            after = value;
          }
          const updated = { ...p, quantity: after };
          return {
            ...d,
            products: d.products.map((x) => (x.id === productId ? updated : x)),
            movements: [movement(updated, before, after, type, reason), ...d.movements],
          };
        }),

      addSupplier: (input: SupplierInput) => commit((d) => ({ ...d, suppliers: [...d.suppliers, { ...input, id: uid() }] })),

      updateSupplier: (id: string, input: SupplierInput) =>
        commit((d) => ({ ...d, suppliers: d.suppliers.map((s) => (s.id === id ? { ...input, id } : s)) })),

      deleteSupplier: (id: string) =>
        commit((d) => ({
          ...d,
          suppliers: d.suppliers.filter((s) => s.id !== id),
          products: d.products.map((p) => (p.supplierId === id ? { ...p, supplierId: null } : p)),
        })),

      assignProducts: (supplierId: string, productIds: string[]) =>
        commit((d) => ({
          ...d,
          products: d.products.map((p) =>
            productIds.includes(p.id) ? { ...p, supplierId } : p.supplierId === supplierId ? { ...p, supplierId: null } : p,
          ),
        })),

      addOrder: (customer: Customer, lines: { productId: string; quantity: number }[], note: string) =>
        commit((d) => {
          const items = [];
          for (const l of lines) {
            const p = d.products.find((x) => x.id === l.productId);
            if (!p) return "Vybraný produkt už neexistuje.";
            items.push({ productId: p.id, name: p.name, sku: p.sku, price: p.price, quantity: l.quantity });
          }
          const year = new Date().getFullYear();
          const maxNo = d.orders.reduce((m, o) => Math.max(m, Number(o.number.split("-").pop()) || 0), 1200);
          const now = new Date().toISOString();
          const order: Order = {
            id: uid(),
            number: `OBJ-${year}-${String(maxNo + 1).padStart(4, "0")}`,
            createdAt: now,
            customer,
            items,
            status: "nova",
            stockDeducted: false,
            history: [{ status: "nova", date: now }],
            note,
          };
          return { ...d, orders: [order, ...d.orders] };
        }),

      /**
       * Pravidlá: prechod z "Nová" do spracovania odpíše tovar zo skladu (ak ho je dosť),
       * zrušenie už odpísanej objednávky tovar vráti. Doručená a zrušená sú konečné stavy.
       */
      setOrderStatus: (orderId: string, to: OrderStatus) =>
        commit((d) => {
          const o = d.orders.find((x) => x.id === orderId);
          if (!o) return "Objednávka neexistuje.";
          if (!nextStatuses(o.status).includes(to))
            return `Zmena zo stavu „${STATUS_LABEL[o.status]}“ na „${STATUS_LABEL[to]}“ nie je povolená.`;
          let next: Db | string = d;
          let stockDeducted = o.stockDeducted;
          if (to === "zrusena" && o.stockDeducted) {
            next = applyOrderStock(d, o, 1);
            stockDeducted = false;
          } else if (to !== "zrusena" && !o.stockDeducted) {
            next = applyOrderStock(d, o, -1);
            stockDeducted = true;
          }
          if (typeof next === "string") return next;
          const updated: Order = { ...o, status: to, stockDeducted, history: [...o.history, { status: to, date: new Date().toISOString() }] };
          return { ...next, orders: next.orders.map((x) => (x.id === orderId ? updated : x)) };
        }),

      /** Objednávka v spracovaní ešte neopustila sklad – pri zmazaní sa tovar vráti. */
      deleteOrder: (orderId: string) =>
        commit((d) => {
          const o = d.orders.find((x) => x.id === orderId);
          if (!o) return "Objednávka neexistuje.";
          const next = o.stockDeducted && o.status === "spracovava" ? applyOrderStock(d, o, 1) : d;
          if (typeof next === "string") return next;
          return { ...next, orders: next.orders.filter((x) => x.id !== orderId) };
        }),

      resetDemo: () => commit(() => createSeed()),
    };
  }, [commit]);

  return { db, ...actions };
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore musí byť použitý vnútri StoreProvider");
  return s;
}
